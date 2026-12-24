import type { Session } from '../types';
import { createAsk, SERVER } from './ask';
import { createOnlineDictionary } from './onlineDictionary';
import { createPodcastAudio } from './podcastAudio';
import { createSharedNotebook } from './sharedNotebook';

const SESSION: Session = { email: 'owner@example.com', token: 'secret' };
const transcript = { sentences: [{ start: 0, end: 1, text: 'Schön!' }], glossary: {} };

/** Gives each address its answer, and notes what was asked. */
function serve(answers: Record<string, unknown>) {
  const requests: { path: string; body: unknown; token?: string }[] = [];
  const request = async (url: string, { body, headers }: RequestInit) => {
    const path = url.slice(SERVER.length);
    const token = (headers as Record<string, string>).Authorization;
    requests.push({ path, body: body && JSON.parse(String(body)), token });
    const answer = answers[path];
    return {
      ok: answer !== undefined,
      json: async () => answer ?? { problem: 'gone' },
      arrayBuffer: async () => answer,
    };
  };
  return { ask: createAsk(request as unknown as typeof fetch), requests };
}

it('sends a transcript, and gets it back', async () => {
  // Transcripts from before also say how large the audio was.
  const { ask, requests } = serve({ '/episodes/e/transcript': { transcript, size: 5 } });
  const notebook = createSharedNotebook(ask);
  await notebook.upload(SESSION, 'e', transcript);
  expect(requests).toEqual([
    { path: '/episodes/e/transcript', body: { transcript }, token: 'Bearer secret' },
  ]);
  expect(await notebook.transcript(SESSION, 'e')).toEqual(transcript);
  await expect(notebook.transcript(SESSION, 'x')).rejects.toMatchObject({ problem: 'gone' });
});

it('looks up words', async () => {
  const entries = { an: [{ kind: 'preposition', senses: [{ meaning: 'on' }] }] };
  const { ask, requests } = serve({ '/words': entries });
  expect(await createOnlineDictionary(ask).lookUp(SESSION, ['an', 'x'])).toEqual(entries);
  expect(requests).toEqual([{ path: '/words', body: { words: ['an', 'x'] }, token: 'Bearer secret' }]);
});

it('asks for a link to the audio of an episode, and downloads from there without the token', async () => {
  const path = '/audio/1/ab?from=x';
  const sound = new ArrayBuffer(3);
  const { ask, requests } = serve({ '/audio': { path }, [path]: sound });
  const audio = createPodcastAudio(ask);
  const episode = { feed: 'https://feed.example', feedId: '720' };
  expect(await audio.link(SESSION, episode)).toBe(SERVER + path);
  expect(requests).toEqual([{ path: '/audio', body: episode, token: 'Bearer secret' }]);
  expect(await audio.download(SESSION, episode)).toBe(sound);
  expect(requests.at(-1)).toEqual({ path, body: undefined, token: undefined });
});
