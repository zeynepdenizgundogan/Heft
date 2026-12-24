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

describe('in the notebook', () => {
  const sentence: SavedSentence = {
    id: 's', createdAt: 1, text: 'Er wartet auf den Bus.', from: 'Das rote Heft', notes: 'auf + accusative',
    mark: { textId: 'gone', color: 'yellow', start: { part: 0, offset: 0 }, end: { part: 0, offset: 22 } },
  };
  const open = async (sentences: SavedSentence[]) => {
    const data = memoryData({ sentences });
    await renderApp(data, '/notebook');
    await fireEvent.press(await screen.findByRole('tab', { name: strings.title }));
    return data;
  };

  it('says how to keep the first sentence', async () => {
    await open([]);
    expect(await screen.findByText(strings.empty)).toBeTruthy();
  });

  it('shows sentences with their note and where they are from, also after the text was deleted', async () => {
    await open([sentence]);
    expect(await screen.findByText(sentence.text)).toBeTruthy();
    expect(screen.getByText('auf + accusative')).toBeTruthy();
    expect(screen.getByText('Das rote Heft')).toBeTruthy();
  });

  it('changes the note and the color of a sentence', async () => {
    const data = await open([sentence]);
    await fireEvent.press(await screen.findByRole('button', { name: sentence.text }));
    await fireEvent.press(screen.getByRole('radio', { name: strings.colors.purple }));
    await fireEvent.changeText(screen.getByLabelText(strings.note), 'warten');
    await press(strings.save);
    expect(await data.sentences.list()).toEqual([
      { ...sentence, id: expect.any(String), notes: 'warten', mark: { ...sentence.mark, color: 'purple' } },
    ]);
    expect((await data.sentences.list())[0]?.id).not.toBe('s');
  });

  it('deletes a sentence and brings it back with Undo', async () => {
    const data = await open([sentence]);
    await press(strings.delete(sentence.text));
    expect(await screen.findByText(strings.empty)).toBeTruthy();
    expect(await data.sentences.list()).toEqual([]);
    await press(shared.words.undo);
    expect(await screen.findByText(sentence.text)).toBeTruthy();
  });
});
