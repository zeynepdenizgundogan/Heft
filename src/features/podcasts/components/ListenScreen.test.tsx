import { act, fireEvent, screen } from '@testing-library/react-native';
import * as audio from 'expo-audio';

import type { Episode, Transcript } from '@/data';
import { strings } from '@/shared/strings';
import { memoryData, renderApp } from '@/testing';

const { sound } = audio as unknown as typeof import('../../../../__mocks__/expo-audio');

const mockRowRendered = jest.fn();
jest.mock('@/features/reader', () => {
  const actual = jest.requireActual('@/features/reader');
  const { createElement } = jest.requireActual('react');
  const ParagraphView = (props: { index: number }) => {
    mockRowRendered(props.index);
    return createElement(actual.ParagraphView, props);
  };
  return { ...actual, ParagraphView };
});

const episode: Episode = {
  id: 'ep', title: '720: Anschluss finden', podcast: 'Easy German', date: '2026-12-19', seconds: 60,
  feed: 'https://feed.example', feedId: '720', addedAt: 1, position: 0, listenedAt: 0,
  source: 'https://feed.example', license: 'All rights reserved', visibility: 'personal',
};
const transcript: Transcript = {
  sentences: [
    { start: 0, end: 5, text: 'Heute geht es um Freunde.' },
    { start: 5, end: 10, text: 'Manuel wartet am Bahnhof.' },
    { start: 20, end: 30, text: 'Bis bald!' },
  ],
  glossary: { Bahnhof: { word: 'der Bahnhof', meaning: 'train station' } },
};
const data = (position = 0) =>
  memoryData({ episodes: [{ episode: { ...episode, position }, transcript, onDevice: true }] });

const { listen } = strings;
const playMark = (sentence: number) =>
  screen.getByRole('button', { name: listen.playFrom(transcript.sentences[sentence]!.text) });
const currentMark = (sentence: number) =>
  screen.queryByRole('button', { name: listen.current(transcript.sentences[sentence]!.text) });
const press = async (name: string) =>
  fireEvent.press(await screen.findByRole('button', { name }));

beforeEach(() => sound.reset());

it('marks the sentence that is spoken, and re-renders only the two rows that change', async () => {
  await renderApp(data(), '/listen/ep');
  await press(listen.play);
  expect(currentMark(0)).toBeTruthy();
  mockRowRendered.mockClear();
  await sound.moveTo(6);
  expect(currentMark(1)).toBeTruthy();
  expect(currentMark(0)).toBeNull();
  expect(new Set(mockRowRendered.mock.calls.flat())).toEqual(new Set([0, 1]));
  mockRowRendered.mockClear();
  await sound.moveTo(7);
  expect(mockRowRendered).not.toHaveBeenCalled();
});

it('re-renders only the row of a word that is tapped while playing', async () => {
  await renderApp(data(), '/listen/ep');
  await press(listen.play);
  mockRowRendered.mockClear();
  await fireEvent.press(await screen.findByText('Bahnhof'));
  await press(strings.common.close);
  expect(new Set(mockRowRendered.mock.calls.flat())).toEqual(new Set([1]));
});

it('starts again from the beginning after the end', async () => {
  await renderApp(data(60), '/listen/ep');
  await press(listen.play);
  expect(sound.now()).toMatchObject({ playing: true, currentTime: 0 });
});

it('plays from a sentence, and goes back 10 seconds', async () => {
  await renderApp(data(), '/listen/ep');
  await screen.findByText('0:00 / 1:00');
  await fireEvent.press(playMark(2));
  expect(sound.now()).toMatchObject({ playing: true, currentTime: 20 });
  await press(listen.backSpoken);
  expect(sound.now().currentTime).toBe(10);
});

it('changes the speed, and goes on where it was', async () => {
  await renderApp(data(), '/listen/ep');
  await press(listen.play);
  await sound.moveTo(6);
  await press(listen.speed('1×'));
  expect(screen.getByRole('radio', { name: '1×' })).toBeChecked();
  await fireEvent.press(screen.getByRole('radio', { name: '0.75×' }));
  expect(sound.now()).toMatchObject({ playing: true, currentTime: 6, playbackRate: 0.75 });
  expect(screen.queryByRole('radio')).toBeNull();
  await press(listen.speed('0.75×'));
  expect(screen.getByRole('radio', { name: '0.75×' })).toBeChecked();
});

it('pauses for a word, saves it, and goes on', async () => {
  const stored = data();
  await renderApp(stored, '/listen/ep');
  await press(listen.play);
  await fireEvent.press(await screen.findByText('Bahnhof'));
  expect(sound.now().playing).toBe(false);
  expect(screen.getByLabelText(strings.reader.meaningLabel).props.value).toBe('train station');
  await press(strings.reader.save);
  await screen.findByRole('button', { name: strings.reader.saved });
  expect(await stored.words.list()).toMatchObject([
    { word: 'der Bahnhof', meaning: 'train station', textId: 'ep' },
  ]);
  await press(strings.common.close);
  expect(sound.now().playing).toBe(true);
});

it('stays paused after a word when it was paused before', async () => {
  await renderApp(data(), '/listen/ep');
  await fireEvent.press(await screen.findByText('Bahnhof'));
  await press(strings.common.close);
  expect(sound.now().playing).toBe(false);
});

it('stops following after scrolling by hand, until the user comes back', async () => {
  await renderApp(data(), '/listen/ep');
  await screen.findByText('Bahnhof');
  expect(screen.queryByRole('button', { name: listen.backToCurrent })).toBeNull();
  const list = screen.getByTestId('transcript');
  const scroll = {
    nativeEvent: {
      contentOffset: { x: 0, y: 90 },
      contentSize: { width: 390, height: 900 },
      layoutMeasurement: { width: 390, height: 600 },
    },
  };
  await fireEvent.scroll(list, scroll);
  expect(screen.queryByRole('button', { name: listen.backToCurrent })).toBeNull();
  // Holding a finger to mark something is not scrolling. The phone cancels the touch then.
  const touch = (type: string, pageY: number) =>
    fireEvent(list, type, { nativeEvent: { touches: [{ pageY }] } });
  await touch('touchStart', 400);
  await touch('touchMove', 300);
  await fireEvent(list, 'touchCancel');
  await fireEvent.scroll(list, scroll);
  expect(screen.queryByRole('button', { name: listen.backToCurrent })).toBeNull();
  await touch('touchStart', 400);
  await touch('touchMove', 300);
  await fireEvent.scroll(list, scroll);
  await press(listen.backToCurrent);
  expect(screen.queryByRole('button', { name: listen.backToCurrent })).toBeNull();
});

it('goes on where the user stopped, also from Today', async () => {
  const stored = data(20);
  await renderApp(stored, '/listen/ep');
  expect(await screen.findByText('0:20 / 1:00')).toBeTruthy();
  await press(listen.play);
  expect(sound.now().currentTime).toBe(20);
  await sound.moveTo(27);
  await press(listen.pause);
  expect((await stored.episodes.list())[0]?.position).toBe(27);

  await press(strings.common.back);
  await screen.findByRole('button', { name: strings.library.findPodcast });
  expect((await stored.preferences.load()).lastEpisodeId).toBe('ep');
});

it('takes over a later place from another device, unless it is playing', async () => {
  const stored = data(20);
  await renderApp(stored, '/listen/ep');
  await screen.findByText('0:20 / 1:00');
  const arrive = async (seconds: number) => {
    await stored.episodes.setPosition('ep', seconds, Date.now() + 1000);
    await act(async () => stored.announcer.tell('elsewhere'));
  };
  await arrive(45);
  expect(await screen.findByText('0:45 / 1:00')).toBeTruthy();
  await press(listen.play);
  expect(sound.now().currentTime).toBe(45);
  await arrive(5);
  expect(sound.now().currentTime).toBe(45);
});

it('shows the last episode on Today', async () => {
  const stored = data(20);
  await stored.preferences.set('lastEpisodeId', 'ep');
  await renderApp(stored, '/');
  await fireEvent.press(await screen.findByText(strings.today.continueListening));
  expect(screen).toHavePathname('/listen/ep');
});

it('deletes the episode after asking, but not its words', async () => {
  const stored = data();
  await stored.words.put({
    id: 'w', word: 'der Bahnhof', meaning: '', sentence: '', textId: 'ep', createdAt: 1,
  });
  await renderApp(stored, '/listen/ep');
  await press(listen.delete);
  expect(await screen.findByText(listen.deleteEverywhereHint)).toBeTruthy();
  await press(listen.deleteEverywhere);
  expect(await screen.findByText(strings.library.noPodcasts)).toBeTruthy();
  expect(await stored.episodes.list()).toEqual([]);
  expect(await stored.words.list()).toHaveLength(1);
});

it('hands a failed delete to the error screen', async () => {
  const stored = data();
  stored.episodes.remove = () => Promise.reject(new Error('no'));
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  await renderApp(stored, '/listen/ep');
  await press(listen.delete);
  const confirm = await screen.findByRole('button', { name: listen.deleteEverywhere });
  await expect(fireEvent.press(confirm)).rejects.toThrow('no');
  jest.restoreAllMocks();
});

it('explains when the episode is not in the library', async () => {
  await renderApp(memoryData(), '/listen/gone');
  expect(await screen.findByText(listen.missing)).toBeTruthy();
});
