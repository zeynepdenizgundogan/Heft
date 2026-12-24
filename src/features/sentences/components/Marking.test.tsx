import { act, fireEvent, screen } from '@testing-library/react-native';
import * as audio from 'expo-audio';

import type { SavedSentence, TextRange } from '@/data';
import { strings as shared } from '@/shared/strings';
import { light } from '@/shared/theme/colors';
import { memoryData, renderApp } from '@/testing';

import { strings } from '../strings';

const { sound } = audio as unknown as typeof import('../../../../__mocks__/expo-audio');

/** Stands in for the browser, which knows what the finger marked. */
let mockMark: (range: TextRange | null) => void;
jest.mock('../hooks/useSelectedRange', () => ({
  useSelectedRange: () => {
    const { useState } = jest.requireActual('react');
    const [range, setRange] = useState(null);
    mockMark = setRange;
    return { range, clear: () => setRange(null) };
  },
  isMarking: () => false,
}));
const mark = (part: number, offset: number, endPart: number, end: number) =>
  act(async () => mockMark({ start: { part, offset }, end: { part: endPart, offset: end } }));

const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));
const behind = (text: string) => {
  const { style } = screen.getAllByText(text)[0]!.props;
  return Object.assign({}, ...[style].flat(Infinity).filter(Boolean)).backgroundColor;
};

const TEXT = '/reader/das-rote-heft';

it('keeps what was marked, with a color, a note and where it is from, and colors it', async () => {
  const data = memoryData();
  await renderApp(data, TEXT);
  await screen.findByText('Montag');
  expect(screen.queryByRole('button', { name: strings.add })).toBeNull();
  await mark(0, 4, 0, 14);
  await press(strings.add);
  expect(screen.getByText('Montag ist')).toBeTruthy();
  expect(screen.getByRole('radio', { name: strings.colors.yellow })).toBeChecked();
  await fireEvent.press(screen.getByRole('radio', { name: strings.colors.green }));
  await fireEvent.changeText(screen.getByLabelText(strings.note), ' the verb is second ');
  await press(strings.add);

  expect(await data.sentences.list()).toEqual([
    {
      id: expect.any(String),
      createdAt: expect.any(Number),
      text: 'Montag ist',
      from: 'Das rote Heft',
      notes: 'the verb is second',
      mark: {
        textId: 'das-rote-heft', color: 'green',
        start: { part: 0, offset: 3 }, end: { part: 0, offset: 13 },
      },
    },
  ]);
  expect(screen.queryByRole('button', { name: strings.add })).toBeNull();
  expect(behind('Montag')).toBe(light.green);
  expect(behind('Jonas')).toBeUndefined();
});

it('colors a word only when the user picks a color, and only where it was tapped', async () => {
  const data = memoryData();
  await renderApp(data, TEXT);
  const save = async () => {
    await press(shared.reader.save);
    await screen.findByRole('button', { name: shared.reader.saved });
  };
  await fireEvent.press(await screen.findByText('Montag'));
  expect(await screen.findByRole('radio', { name: strings.noColor })).toBeChecked();
  await save();
  expect((await data.words.list())[0]).not.toHaveProperty('marks');

  await fireEvent.press(screen.getByRole('radio', { name: strings.colors.blue }));
  await save();
  expect(await data.words.list()).toMatchObject([
    { marks: [{ textId: 'das-rote-heft', color: 'blue', start: { part: 0, offset: 3 }, end: { part: 0, offset: 9 } }] },
  ]);
  await press(shared.common.close);
  expect(behind('Montag')).toBe(light.blue);
  expect(behind('Jonas')).toBeUndefined();

  await fireEvent.press(screen.getByText('Montag'));
  expect(await screen.findByRole('radio', { name: strings.colors.blue })).toBeChecked();
  await fireEvent.press(screen.getByRole('radio', { name: strings.noColor }));
  await save();
  await press(shared.common.close);
  expect(behind('Montag')).toBeUndefined();
});

describe('a word that was colored here', () => {
  const place = { textId: 'das-rote-heft', start: { part: 0, offset: 3 }, end: { part: 0, offset: 9 } };
  const saved = {
    id: 'w', word: 'der Montag', meaning: 'another meaning', sentence: '', textId: 'das-rote-heft', createdAt: 1,
    details: { kind: 'noun', senses: [{ meaning: 'another meaning' }] },
    marks: [{ ...place, color: 'blue' as const }],
  };

  it('opens with its color, also when it was saved with another meaning, and stays one word', async () => {
    const data = memoryData({ words: [saved] });
    await renderApp(data, TEXT);
    await fireEvent.press(await screen.findByText('Montag'));
    expect(await screen.findByRole('radio', { name: strings.colors.blue })).toBeChecked();
    expect(await screen.findByRole('button', { name: shared.reader.saved })).toBeDisabled();

    await fireEvent.press(screen.getByRole('radio', { name: strings.noColor }));
    await press(shared.reader.save);
    await screen.findByRole('button', { name: shared.reader.saved });
    const { marks, ...uncolored } = saved;
    expect(marks).toHaveLength(1);
    expect(await data.words.list()).toEqual([{ ...uncolored, id: expect.any(String) }]);
  });

  it('shows its own color when the same place was also kept as a sentence', async () => {
    const sentence: SavedSentence = {
      id: 's', createdAt: 2, text: 'Montag', from: 'Das rote Heft', mark: { ...place, color: 'yellow' },
    };
    await renderApp(memoryData({ words: [saved], sentences: [sentence] }), TEXT);
    await screen.findByText('Montag');
    expect(behind('Montag')).toBe(light.blue);
  });
});

it('says so when it could not be kept, and does not lose the note', async () => {
  const data = memoryData();
  data.sentences.put = () => Promise.reject(new Error('full'));
  await renderApp(data, TEXT);
  await screen.findByText('Montag');
  await mark(0, 3, 0, 9);
  await press(strings.add);
  await fireEvent.changeText(screen.getByLabelText(strings.note), 'my note');
  await press(strings.add);
  expect(await screen.findByText(strings.failed)).toBeTruthy();
  expect(screen.getByDisplayValue('my note')).toBeTruthy();
});

/** Opens an episode and plays it. */
async function playEpisode() {
  sound.reset();
  const data = memoryData({
    episodes: [
      {
        episode: {
          id: 'ep', title: '720: Anschluss', podcast: 'Easy German', date: null, seconds: 60, feed: '', feedId: '',
          addedAt: 1, position: 0, listenedAt: 0, source: '', license: '', visibility: 'personal',
        },
        transcript: {
          sentences: [{ start: 0, end: 5, text: 'Heute geht es' }, { start: 5, end: 9, text: 'um Freunde.' }],
          glossary: {},
        },
        onDevice: true,
      },
    ],
  });
  await renderApp(data, '/listen/ep');
  await press(shared.listen.play);
  return data;
}

it('stops the sound of an episode while something is marked, and names the episode', async () => {
  const data = await playEpisode();
  await mark(0, 6, 1, 11);
  expect(sound.now().playing).toBe(false);
  await press(strings.add);
  await press(strings.add);
  expect(sound.now().playing).toBe(true);
  expect(await data.sentences.list()).toMatchObject([
    { text: 'geht es um Freunde.', from: 'Easy German · 720: Anschluss' },
  ]);
});

it('leaves the sound off when the user goes away while something is marked', async () => {
  await playEpisode();
  await mark(0, 6, 1, 11);
  await press(shared.common.back);
  expect(sound.now().playing).toBe(false);
});

it('goes on playing after a word was opened from a marked text, but not before it is closed', async () => {
  await playEpisode();
  await mark(0, 6, 1, 11);
  await fireEvent.press(screen.getByText('Heute'));
  await act(async () => mockMark(null));
  expect(sound.now().playing).toBe(false);
  await press(shared.common.close);
  expect(sound.now().playing).toBe(true);
});

it('leaves the sound off when the user stopped it while something was marked', async () => {
  await playEpisode();
  await mark(0, 6, 1, 11);
  await press(shared.listen.play);
  await press(shared.listen.pause);
  await act(async () => mockMark(null));
  expect(sound.now().playing).toBe(false);
});
