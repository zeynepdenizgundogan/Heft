import { fireEvent, screen } from '@testing-library/react-native';

import { ServerError, type PodcastHelper, type Transcript } from '@/data';
import { strings } from '@/shared/strings';
import { memoryData, OWNER, renderApp } from '@/testing';

const { podcasts } = strings;
const feed = 'https://feed.example/easy?x=1&y=2';
const transcript: Transcript = {
  sentences: [{ start: 0, end: 2, text: 'Hallihallo und willkommen.' }],
  glossary: { willkommen: { word: 'willkommen', meaning: 'welcome' } },
};
const helper: Partial<PodcastHelper> = {
  find: async (_session, name) =>
    name === 'Easy German' ? [{ title: 'Easy German', author: 'Cari und Manuel', feed }] : [],
  episodes: async () => [
    { id: 'ep/1', title: '720: Anschluss finden', date: '2026-12-19', seconds: 1743 },
    { id: 'ep/2', title: '719: 20 Jahre', date: null, seconds: null },
  ],
  fetchAudio: async () => undefined,
  transcript: async () => transcript,
};

const press = async (name: string | RegExp) =>
  fireEvent.press(await screen.findByRole('button', { name }));

async function pickEpisode() {
  await press(strings.library.findPodcast);
  await fireEvent.changeText(await screen.findByLabelText(podcasts.name), 'Easy German');
  await press(podcasts.search);
  await press(/Cari und Manuel/);
  await press(/720: Anschluss finden/);
}

it('finds an episode, prepares it without keeping its audio, and opens it', async () => {
  const data = memoryData({ podcastHelper: helper });
  await renderApp(data, '/library');
  await pickEpisode();
  await press(podcasts.transcribe);

  expect(await screen.findByText('willkommen')).toBeTruthy();
  expect(await data.episodes.list()).toMatchObject([
    { title: '720: Anschluss finden', podcast: 'Easy German', feed, visibility: 'personal', onDevice: false },
  ]);
  await press(strings.common.back);
  expect(await screen.findByText(new RegExp(podcasts.inLibrary))).toBeTruthy();
});

it('shows the current step, the reason of a failure, and tries again', async () => {
  let answer: (transcript: Transcript) => void = () => undefined;
  const asked = jest
    .fn()
    .mockRejectedValueOnce(new ServerError('quota', '22:59'))
    .mockImplementationOnce(() => new Promise<Transcript>((resolve) => (answer = resolve)));
  const data = memoryData({
    podcastHelper: { ...helper, transcript: asked },
  });
  await renderApp(data, '/library');
  await pickEpisode();
  await press(podcasts.transcribe);
  expect(await screen.findByText(podcasts.problems.quotaUntil(22, 59))).toBeTruthy();
  expect(await data.episodes.list()).toEqual([]);

  await press(strings.error.retry);
  const { done, current, waiting } = podcasts.stepStates;
  expect(await screen.findByLabelText(`${podcasts.steps.transcript}, ${current}`)).toBeTruthy();
  expect(screen.getByLabelText(`${podcasts.steps.audio}, ${done}`)).toBeTruthy();
  expect(screen.getByLabelText(`${podcasts.steps.saving}, ${waiting}`)).toBeTruthy();
  answer(transcript);
  expect(await screen.findByText('willkommen')).toBeTruthy();
});

it('keeps nothing when the sheet is closed halfway', async () => {
  let aborted = false;
  const fetchAudio: PodcastHelper['fetchAudio'] = (_session, _feed, _id, options) =>
    new Promise((_resolve, reject) =>
      options?.signal?.addEventListener('abort', () => {
        aborted = true;
        reject(new Error('aborted'));
      }),
    );
  const data = memoryData({
    podcastHelper: { ...helper, fetchAudio },
  });
  await renderApp(data, '/library');
  await pickEpisode();
  await press(podcasts.transcribe);
  await screen.findByText(podcasts.keepOpen);
  await press(strings.common.close);
  expect(aborted).toBe(true);
  expect(await data.episodes.list()).toEqual([]);
});

it('filters the episodes, and says when no podcast has the name', async () => {
  await renderApp(
    memoryData({ podcastHelper: helper }),
    '/podcasts',
  );
  await fireEvent.changeText(await screen.findByLabelText(podcasts.name), 'xyz');
  await press(podcasts.search);
  expect(await screen.findByText(podcasts.noneFound)).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText(podcasts.name), 'Easy German');
  await press(podcasts.search);
  await press(/Cari und Manuel/);
  await fireEvent.changeText(await screen.findByLabelText(podcasts.filter), 'jahre');
  expect(screen.queryByText('720: Anschluss finden')).toBeNull();
  expect(screen.getByText('719: 20 Jahre')).toBeTruthy();
});

it('asks to log in again when the server has ended the session', async () => {
  const find = () => Promise.reject(new ServerError('signedOut'));
  await renderApp(memoryData({ podcastHelper: { ...helper, find } }), '/podcasts');
  await fireEvent.changeText(await screen.findByLabelText(podcasts.name), 'Easy German');
  await press(podcasts.search);
  expect(await screen.findByText(strings.account.expired)).toBeTruthy();
});

it('goes on with the session of another tab that has logged in again', async () => {
  const newer = { ...OWNER, token: 'newer' };
  const find: PodcastHelper['find'] = async (session, ...rest) => {
    if (session.token !== 'newer') throw new ServerError('signedOut');
    return helper.find!(session, ...rest);
  };
  const data = memoryData({ podcastHelper: { ...helper, find } });
  await renderApp(data, '/podcasts');
  await fireEvent.changeText(await screen.findByLabelText(podcasts.name), 'Easy German');
  await data.sessions.keep(newer, true);
  await press(podcasts.search);
  await press(strings.error.retry);
  expect(await screen.findByText('Cari und Manuel')).toBeTruthy();
});
