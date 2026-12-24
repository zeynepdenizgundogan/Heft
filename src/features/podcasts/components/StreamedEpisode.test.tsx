/** Episodes whose audio is not on this device: they play from the podcast itself. */
import { fireEvent, screen } from '@testing-library/react-native';
import * as audio from 'expo-audio';

import { ServerError, type Episode, type PodcastAudio, type Transcript } from '@/data';
import { strings } from '@/shared/strings';
import { memoryData, renderApp } from '@/testing';

const { sound } = audio as unknown as typeof import('../../../../__mocks__/expo-audio');

const episode: Episode = {
  id: 'ep', title: '720: Anschluss finden', podcast: 'Easy German', date: '2026-12-19', seconds: 60,
  feed: 'https://feed.example', feedId: '720', addedAt: 1, position: 0, listenedAt: 0,
  source: 'https://feed.example', license: 'All rights reserved', visibility: 'personal',
};
const transcript: Transcript = {
  sentences: [
    { start: 0, end: 5, text: 'Manuel wartet am Bahnhof.' },
    { start: 20, end: 30, text: 'Bis bald!' },
  ],
  glossary: {},
};
const { listen, podcasts } = strings;
const press = async (name: string) =>
  fireEvent.press(await screen.findByRole('button', { name }));
const offline = () => Promise.reject(new ServerError('offline'));
const data = (podcastAudio: Partial<PodcastAudio>, position = 0) =>
  memoryData({ episodes: [{ episode: { ...episode, position }, transcript }], podcastAudio });
/** Gives another link each time it is asked. */
const links = () => {
  let count = 0;
  return jest.fn<ReturnType<PodcastAudio['link']>, unknown[]>(async () => `link:${++count}`);
};

beforeEach(() => sound.reset());

it('plays from a link, from where the user stopped', async () => {
  const link = links();
  await renderApp(data({ link }, 20), '/listen/ep');
  await press(listen.play);
  expect(sound.now()).toMatchObject({ uri: 'link:1', playing: true, currentTime: 20 });
  expect(link).toHaveBeenCalledTimes(1);
  expect(link.mock.calls[0]?.[1]).toMatchObject({ feed: episode.feed, feedId: '720' });
});

it('starts by itself when Play is tapped before the link is there', async () => {
  let answer: (link: string) => void = () => undefined;
  await renderApp(data({ link: () => new Promise((resolve) => (answer = resolve)) }), '/listen/ep');
  await press(listen.playFrom('Bis bald!'));
  expect(screen.getByText(podcasts.busy)).toBeTruthy();
  answer('link:late');
  await screen.findByRole('button', { name: listen.pause });
  expect(sound.now()).toMatchObject({ uri: 'link:late', playing: true, currentTime: 20 });
});

it('gets a new link when the old one stops working, and goes on at the same place and speed', async () => {
  await renderApp(data({ link: links() }), '/listen/ep');
  await press(listen.play);
  await press(listen.speed('1×'));
  await fireEvent.press(screen.getByRole('radio', { name: '1.25×' }));
  await sound.moveTo(25);
  await sound.fail();
  expect(screen.getByText(listen.playFailed)).toBeTruthy();
  await press(listen.play);
  await screen.findByRole('button', { name: listen.pause });
  expect(sound.now()).toMatchObject({
    uri: 'link:2', playing: true, currentTime: 25, playbackRate: 1.25,
  });
});

it('plays the link it has when an iPhone did not let it start by itself', async () => {
  const link = links();
  await renderApp(data({ link }), '/listen/ep');
  await press(listen.play);
  await sound.fail();
  await press(listen.play);
  await screen.findByRole('button', { name: listen.pause });
  await sound.fail();
  await press(listen.play);
  expect(sound.now()).toMatchObject({ uri: 'link:2', playing: true });
  expect(link).toHaveBeenCalledTimes(2);
});

it('can be read without internet, says that listening needs it, and tries again', async () => {
  const link = jest.fn().mockImplementationOnce(offline).mockImplementation(async () => 'link:1');
  const stored = data({ link });
  await renderApp(stored, '/listen/ep');
  expect(await screen.findByText(listen.needsInternet)).toBeTruthy();
  await fireEvent.press(await screen.findByText('Bahnhof'));
  await press(strings.reader.save);
  await screen.findByRole('button', { name: strings.reader.saved });
  expect(await stored.words.list()).toMatchObject([{ sentence: 'Manuel wartet am Bahnhof.' }]);
  await press(strings.common.close);
  expect(sound.now().playing).toBe(false);
  await press(listen.play);
  await screen.findByRole('button', { name: listen.pause });
  expect(screen.queryByText(listen.needsInternet)).toBeNull();
});

it('downloads only when asked to, and tries again after a lost connection', async () => {
  const download = jest.fn().mockImplementationOnce(offline).mockResolvedValue(new ArrayBuffer(1));
  const stored = data({ download });
  await renderApp(stored, '/library');
  await screen.findByText(episode.title);
  expect(screen.queryByText(podcasts.onDevice)).toBeNull();
  await press(podcasts.download(episode.title));
  expect(await screen.findByText(podcasts.problems.offline)).toBeTruthy();
  await press(podcasts.download(episode.title));
  expect(await screen.findByText(podcasts.onDevice)).toBeTruthy();
  expect(screen.queryByRole('button', { name: podcasts.download(episode.title) })).toBeNull();
  expect(await stored.episodes.list()).toMatchObject([{ onDevice: true }]);
});

it('removes only the download, and plays from the internet after that', async () => {
  const stored = memoryData({
    episodes: [{ episode, transcript, onDevice: true }],
    podcastAudio: { link: links() },
  });
  await renderApp(stored, '/listen/ep');
  await press(listen.delete);
  expect(await screen.findByText(listen.removeDownloadHint)).toBeTruthy();
  await press(listen.removeDownload);
  await press(podcasts.download(episode.title));
  expect(await stored.episodes.list()).toMatchObject([{ hasTranscript: true, onDevice: false }]);
});

it('offers only to delete it everywhere when it is not downloaded', async () => {
  await renderApp(data({ link: links() }), '/listen/ep');
  await press(listen.delete);
  expect(await screen.findByRole('button', { name: listen.deleteEverywhere })).toBeTruthy();
  expect(screen.queryByRole('button', { name: listen.removeDownload })).toBeNull();
});

it('gets a transcript that has not arrived yet when the episode is opened', async () => {
  const get = jest.fn().mockImplementationOnce(offline).mockResolvedValue(transcript);
  const stored = memoryData({
    episodes: [{ episode, transcript: null }],
    notebook: { transcript: get },
    podcastAudio: { link: links() },
  });
  await renderApp(stored, '/listen/ep');
  expect(await screen.findByText(podcasts.problems.offline)).toBeTruthy();
  await press(strings.error.retry);
  expect(await screen.findByText('Bahnhof')).toBeTruthy();
  expect(await stored.episodes.transcript('ep')).toEqual(transcript);
});
