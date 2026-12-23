/** Episodes that come from another device through Heft's server. */
import { fireEvent, screen } from '@testing-library/react-native';

import { ServerError, type Episode, type SharedNotebook, type Synced, type Transcript } from '@/data';
import { strings } from '@/shared/strings';
import { memoryData, renderApp } from '@/testing';

const episode: Episode = {
  id: 'ep', title: '720: Anschluss finden', podcast: 'Easy German', date: '2026-12-19', seconds: 60,
  feed: 'https://feed.example', feedId: '720', addedAt: 1, position: 0, listenedAt: 0,
  source: 'https://feed.example', license: 'All rights reserved', visibility: 'personal',
};
const transcript: Transcript = {
  sentences: [{ start: 0, end: 5, text: 'Manuel wartet am Bahnhof.' }],
  glossary: {},
};
const synced: Synced = { revision: 1, items: ['ep'], sending: [], positions: {} };
const { listen, podcasts } = strings;
const press = async (name: string) =>
  fireEvent.press(await screen.findByRole('button', { name }));

it('downloads an episode when it is tapped, and tries again after a lost connection', async () => {
  let online = false;
  const download = jest.fn<ReturnType<SharedNotebook['download']>, unknown[]>(async () => {
    if (!online) throw new ServerError('offline');
    return { transcript, audio: new ArrayBuffer(1) };
  });
  const stored = memoryData({ episodes: [{ episode, transcript: null }], notebook: { download } });
  await renderApp(stored, '/library');
  expect(await screen.findByText(new RegExp(podcasts.away))).toBeTruthy();
  await fireEvent.press(await screen.findByText(episode.title));
  expect(await screen.findByText(podcasts.problems.offline)).toBeTruthy();
  online = true;
  await press(strings.error.retry);
  expect(await screen.findByText('Bahnhof')).toBeTruthy();
  expect(await stored.episodes.list()).toMatchObject([{ id: 'ep', onDevice: true }]);
});

it('removes an episode from this device only, once the server has it', async () => {
  const stored = memoryData({ episodes: [{ episode, transcript }], preferences: { synced } });
  await renderApp(stored, '/listen/ep');
  await press(listen.delete);
  expect(await screen.findByText(listen.removeHereHint)).toBeTruthy();
  await press(listen.removeHere);
  expect(await screen.findByText(new RegExp(podcasts.away))).toBeTruthy();
  expect(await stored.episodes.list()).toMatchObject([{ id: 'ep', onDevice: false }]);
});

it('does not offer that for an episode that is nowhere else', async () => {
  await renderApp(memoryData({ episodes: [{ episode, transcript }] }), '/listen/ep');
  await press(listen.delete);
  expect(await screen.findByText(listen.notShared)).toBeTruthy();
  expect(screen.getByRole('button', { name: listen.removeHere })).toBeDisabled();
});
