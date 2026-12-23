import type { ServerError, Session } from '../types';
import { createAsk, SERVER } from './ask';
import { createSharedNotebook, PART } from './sharedNotebook';

const SESSION: Session = { email: 'owner@example.com', token: 'secret' };
const transcript = { sentences: [{ start: 0, end: 1, text: 'Schön!' }], glossary: {} };
const audio = new Uint8Array(PART + 5).map((_, index) => index % 251).buffer;

/** Keeps what is posted and gives it back, as the real server does. */
function server() {
  const files = new Map<string, BodyInit>();
  const request = async (url: string, { method, body }: RequestInit) => {
    const path = url.slice(SERVER.length);
    if (method === 'POST') {
      files.set(path, body as BodyInit);
      return { ok: true, json: async () => ({}) };
    }
    const file = files.get(path);
    if (!file) return { ok: false, json: async () => ({ problem: 'gone' }) };
    return { ok: true, json: async () => JSON.parse(String(file)), arrayBuffer: async () => file };
  };
  const notebook = createSharedNotebook(createAsk(request as unknown as typeof fetch));
  return { notebook, files };
}

it('sends an episode in parts and puts it together again', async () => {
  const { notebook, files } = server();
  await notebook.upload(SESSION, 'e', { transcript, audio });
  expect([...files.keys()]).toEqual(['transcript', '0', '1'].map((name) => `/episodes/e/${name}`));
  const onProgress = jest.fn();
  const back = await notebook.download(SESSION, 'e', { onProgress });
  expect(back.transcript).toEqual(transcript);
  expect(Buffer.from(back.audio).equals(Buffer.from(audio))).toBe(true);
  expect(onProgress).toHaveBeenLastCalledWith(1);
});

it('does not take half an episode for a whole one', async () => {
  const { notebook, files } = server();
  await notebook.upload(SESSION, 'e', { transcript, audio });
  files.set('/episodes/e/1', new ArrayBuffer(2) as BodyInit);
  await expect(notebook.download(SESSION, 'e')).rejects.toMatchObject<Partial<ServerError>>({
    problem: 'offline',
  });
  files.delete('/episodes/e/0');
  await expect(notebook.download(SESSION, 'e')).rejects.toMatchObject({ problem: 'gone' });
});
