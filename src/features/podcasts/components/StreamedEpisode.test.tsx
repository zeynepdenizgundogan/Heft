/** Episodes whose audio is not on this device: they play from the podcast itself. */
import { act, fireEvent, screen } from '@testing-library/react-native';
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

it('gets a new link when the sound breaks off, and goes on at the same place and speed', async () => {
  const stored = data({ link: links() });
  await renderApp(stored, '/listen/ep');
  await press(listen.play);
  await press(listen.speed('1×'));
  await fireEvent.press(screen.getByRole('radio', { name: '1.25×' }));
  await sound.moveTo(25);
  await sound.fail();
  expect(screen.getByText(listen.playFailed)).toBeTruthy();
  expect(screen.getByText('0:25 / 1:00')).toBeTruthy();
  expect(await stored.episodes.list()).toMatchObject([{ position: 25 }]);
  await press(listen.play);
  expect(sound.now()).toMatchObject({
    uri: 'link:2', playing: true, currentTime: 25, playbackRate: 1.25,
  });
  expect(screen.queryByText(listen.playFailed)).toBeNull();
});

it('says that listening needs internet when that is lost while playing', async () => {
  const link = jest.fn().mockResolvedValueOnce('link:1').mockImplementation(offline);
  await renderApp(data({ link }), '/listen/ep');
  await press(listen.play);
  await sound.moveTo(25);
  await sound.fail();
  expect(await screen.findByText(listen.needsInternet)).toBeTruthy();
  expect(link).toHaveBeenCalledTimes(2);
});

it('does not ask for links again and again when none of them works', async () => {
  const link = links();
  await renderApp(data({ link }), '/listen/ep');
  await press(listen.play);
  await sound.fail();
  await sound.fail();
  await sound.fail();
  expect(link).toHaveBeenCalledTimes(2);
});

it('gets a new link when the first one broke before Play was tapped', async () => {
  await renderApp(data({ link: links() }), '/listen/ep');
  await screen.findByText('Bahnhof');
  await sound.fail();
  await press(listen.play);
  await screen.findByRole('button', { name: listen.pause });
  expect(sound.now()).toMatchObject({ uri: 'link:2', playing: true });
});

it('goes on after a word when the link came while the word was open', async () => {
  let answer: (link: string) => void = () => undefined;
  await renderApp(data({ link: () => new Promise((resolve) => (answer = resolve)) }), '/listen/ep');
  await press(listen.play);
  await fireEvent.press(await screen.findByText('Bahnhof'));
  await act(async () => answer('link:late'));
  expect(sound.now().playing).toBe(false);
  await press(strings.common.close);
  expect(sound.now()).toMatchObject({ uri: 'link:late', playing: true });
  // A pause after that is a pause.
  await press(listen.pause);
  await fireEvent.press(await screen.findByText('Bahnhof'));
  await press(strings.common.close);
  expect(sound.now().playing).toBe(false);
});

it('keeps the place when the length is not known yet', async () => {
  let answer: (link: string) => void = () => undefined;
  const link = () => new Promise<string>((resolve) => (answer = resolve));
  const unknown = { ...episode, seconds: null, position: 20 };
  await renderApp(
    memoryData({ episodes: [{ episode: unknown, transcript }], podcastAudio: { link } }),
    '/listen/ep',
  );
  await press(listen.play);
  await act(async () => answer('link:1'));
  expect(sound.now()).toMatchObject({ playing: true, currentTime: 20 });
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

it('offers to remove a download that finished while the episode was open', async () => {
  const stored = data({ link: links() });
  await renderApp(stored, '/listen/ep');
  await screen.findByText('Bahnhof');
  await act(async () => stored.episodes.addAudio('ep', new ArrayBuffer(1)));
  await press(listen.delete);
  expect(await screen.findByRole('button', { name: listen.removeDownload })).toBeTruthy();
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
