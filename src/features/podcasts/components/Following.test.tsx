import { act, fireEvent, screen } from '@testing-library/react-native';
import * as audio from 'expo-audio';

import type { Episode, Transcript } from '@/data';
import { strings } from '@/shared/strings';
import { memoryData, renderApp } from '@/testing';

const { sound } = audio as unknown as typeof import('../../../../__mocks__/expo-audio');
const { listen } = strings;

const episode: Episode = {
  id: 'ep', title: '720: Anschluss finden', podcast: 'Easy German', date: '2026-12-19', seconds: 60,
  feed: 'https://feed.example', feedId: '720', addedAt: 1, position: 0, listenedAt: 0,
  source: 'https://feed.example', license: 'All rights reserved', visibility: 'personal',
};
const transcript: Transcript = {
  sentences: [
    { start: 0, end: 20, text: 'Heute geht es um Freunde.' },
    { start: 20, end: 60, text: 'Manuel wartet am Bahnhof.' },
  ],
  glossary: {},
};

const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));
const isFollowing = () => screen.queryByRole('button', { name: listen.backToCurrent }) === null;
const wait = (ms: number) => act(async () => jest.advanceTimersByTime(ms));

const list = () => screen.getByTestId('transcript');
const touch = (type: string, pageY: number) =>
  fireEvent(list(), type, { nativeEvent: { touches: [{ pageY }] } });
const scroll = () =>
  fireEvent.scroll(list(), {
    nativeEvent: {
      contentOffset: { x: 0, y: 90 },
      contentSize: { width: 390, height: 900 },
      layoutMeasurement: { width: 390, height: 600 },
    },
  });
async function scrollByHand() {
  await touch('touchStart', 400);
  await touch('touchMove', 300);
  await scroll();
  await fireEvent(list(), 'touchEnd');
}

beforeEach(async () => {
  sound.reset();
  await renderApp(memoryData({ episodes: [{ episode, transcript, onDevice: true }] }), '/listen/ep');
  await screen.findByText('Bahnhof');
  jest.useFakeTimers();
});
afterEach(() => jest.useRealTimers());

it('goes on following when a finger only rests on the page, or shakes a little', async () => {
  await press(listen.play);
  await touch('touchStart', 400);
  await touch('touchMove', 396);
  await scroll();
  expect(isFollowing()).toBe(true);
});

it('comes back by itself 5 seconds after the last scrolling by hand', async () => {
  await press(listen.play);
  await scrollByHand();
  expect(isFollowing()).toBe(false);
  await wait(4000);
  // It still rolls on after the finger has left.
  await scroll();
  await wait(4000);
  expect(isFollowing()).toBe(false);
  await wait(1000);
  expect(isFollowing()).toBe(true);
});

it('stays where the user scrolled while the sound is paused, and comes back with Play', async () => {
  await scrollByHand();
  await wait(60_000);
  expect(isFollowing()).toBe(false);
  await press(listen.play);
  expect(isFollowing()).toBe(true);
});

it('does not come back while a word is open', async () => {
  await press(listen.play);
  await scrollByHand();
  await fireEvent.press(screen.getByText('Bahnhof'));
  await wait(60_000);
  expect(isFollowing()).toBe(false);
  await press(strings.common.close);
  expect(isFollowing()).toBe(false);
  await wait(5000);
  expect(isFollowing()).toBe(true);
});
