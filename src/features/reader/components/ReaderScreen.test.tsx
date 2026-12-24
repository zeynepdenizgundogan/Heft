import { act, fireEvent, screen } from '@testing-library/react-native';

import { Linking } from 'react-native';

import { defineContent, type Dictionary, type SavedWord } from '@/data';
import { strings } from '@/shared/strings';
import { memoryData, renderApp } from '@/testing';

const mockTokenRendered = jest.fn();
jest.mock('./WordToken', () => {
  const React = jest.requireActual('react');
  const { Text } = jest.requireActual('react-native');
  // Same memo as the real component, plus a record of every render.
  const WordToken = React.memo((props: { text: string; index: number; onPress: (i: number) => void }) => {
    mockTokenRendered(props.text);
    return <Text onPress={() => props.onPress(props.index)}>{props.text}</Text>;
  });
  WordToken.displayName = 'WordToken';
  return { WordToken };
});

const URL = '/reader/das-rote-heft';

it('without internet, shows the short meaning of a tapped word and saves an edit', async () => {
  const data = memoryData();
  await renderApp(data, URL);
  await fireEvent.press(await screen.findByText('Bahnhof'));

  expect(await screen.findByText(strings.word.needsInternet)).toBeTruthy();
  expect(screen.getByLabelText(strings.reader.wordLabel).props.value).toBe('der Bahnhof');
  expect(screen.getByLabelText(strings.reader.meaningLabel).props.value).toBe('train station');

  await fireEvent.changeText(screen.getByLabelText(strings.reader.wordLabel), 'der Hauptbahnhof');
  await fireEvent.press(await screen.findByRole('button', { name: strings.reader.save }));

  expect(await screen.findByRole('button', { name: strings.reader.saved })).toBeTruthy();
  expect(await data.words.list()).toMatchObject([
    {
      word: 'der Hauptbahnhof',
      meaning: 'train station',
      sentence: '',
      textId: 'das-rote-heft',
    },
  ]);
});

describe('with the dictionary', () => {
  const sense = (meaning: string, grammar?: string[], german?: string) => ({
    meaning, ...(grammar && { grammar }), ...(german && { example: { german, english: `English of ${german}` } }),
  });
  const wait = sense('to wait', ['auf + accusative'], 'Ich warte auf dich.');
  const dictionary: Dictionary = {
    warten: [{ kind: 'verb', senses: [sense('to maintain (a car)', ['accusative']), wait] }],
  };
  const library = [
    defineContent({
      id: 'text', title: 'Text', level: null, body: 'Er wartet auf den Bus.', source: '', license: '',
      visibility: 'personal', glossary: { wartet: { word: 'warten', meaning: 'to wait' } },
    }),
  ];

  it('shows meanings with their prepositions and sentences, the one used here first', async () => {
    const data = memoryData({ library, dictionary });
    await renderApp(data, '/reader/text');
    await fireEvent.press(await screen.findByText('wartet'));

    expect(await screen.findByText(strings.word.usedHere)).toBeTruthy();
    expect(screen.getByText('auf + accusative')).toBeTruthy();
    expect(screen.getByText('Ich warte auf dich.')).toBeTruthy();
    expect(screen.getByText('English of Ich warte auf dich.')).toBeTruthy();
    expect(screen.getByText('to maintain (a car)')).toBeTruthy();
    expect(screen.getAllByText('Er wartet auf den Bus.')).toHaveLength(1);
    expect(screen.queryByLabelText(strings.reader.meaningLabel)).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: strings.reader.save }));
    await screen.findByRole('button', { name: strings.reader.saved });
    const [saved] = await data.words.list();
    expect(saved).toMatchObject({
      word: 'warten', meaning: 'to wait', sentence: '', details: { kind: 'verb', senses: [wait, { meaning: 'to maintain (a car)' }] },
    });
  });

  it('saves the notes of the user, and shows them when the word is tapped again', async () => {
    const data = memoryData({ library, dictionary });
    await renderApp(data, '/reader/text');
    await fireEvent.press(await screen.findByText('wartet'));
    await screen.findByText('to wait');
    await fireEvent.press(await screen.findByRole('button', { name: strings.reader.save }));
    await screen.findByRole('button', { name: strings.reader.saved });

    await fireEvent.press(screen.getByRole('button', { name: strings.common.close }));
    await fireEvent.press(screen.getByText('wartet'));
    await screen.findByText('to wait');
    await fireEvent.changeText(screen.getByLabelText(strings.word.notes), 'nicht: für');
    await fireEvent.press(screen.getByRole('button', { name: strings.reader.save }));
    await screen.findByRole('button', { name: strings.reader.saved });
    expect(await data.words.list()).toMatchObject([{ word: 'warten', notes: 'nicht: für' }]);

    await fireEvent.press(screen.getByRole('button', { name: strings.common.close }));
    await fireEvent.press(screen.getByText('wartet'));
    expect(await screen.findByDisplayValue('nicht: für')).toBeTruthy();
  });

  const saved: SavedWord = {
    id: 'old', word: 'warten', meaning: 'to wait', sentence: 'Er wartet.', textId: 'before', createdAt: 1,
  };

  it('loses nothing when notes are added without internet', async () => {
    const details = dictionary.warten![0]!;
    const data = memoryData({ library, words: [{ ...saved, details }] });
    await renderApp(data, '/reader/text');
    await fireEvent.press(await screen.findByText('wartet'));
    await screen.findByText(strings.word.needsInternet);
    await fireEvent.changeText(screen.getByLabelText(strings.word.notes), 'auf!');
    await fireEvent.press(screen.getByRole('button', { name: strings.reader.save }));
    await screen.findByRole('button', { name: strings.reader.saved });
    expect(await data.words.list()).toEqual([{ ...saved, id: expect.any(String), details, notes: 'auf!' }]);
  });

  it('adds the details to a word that was saved without them, instead of a second word', async () => {
    const short = { ...saved, meaning: 'wait', notes: 'auf!' };
    const glossary = { wartet: { word: 'warten', meaning: 'wait' } };
    const data = memoryData({ library: [{ ...library[0]!, glossary }], dictionary, words: [short] });
    await renderApp(data, '/reader/text');
    await fireEvent.press(await screen.findByText('wartet'));
    expect(await screen.findByDisplayValue('auf!')).toBeTruthy();
    await fireEvent.press(await screen.findByRole('button', { name: strings.reader.save }));
    await screen.findByRole('button', { name: strings.reader.saved });
    expect(await data.words.list()).toMatchObject([{ meaning: 'to wait', notes: 'auf!', details: { kind: 'verb' } }]);
  });

  it('waits for the dictionary before saving, but not forever', async () => {
    const data = memoryData({ library, dictionary });
    data.dictionary.lookUp = () => new Promise(() => undefined);
    await renderApp(data, '/reader/text');
    const word = await screen.findByText('wartet');
    jest.useFakeTimers();
    try {
      await fireEvent.press(word);
      expect(screen.getByRole('button', { name: strings.reader.save })).toBeDisabled();
      await act(async () => jest.advanceTimersByTime(10_000));
      expect(screen.getByText(strings.word.needsInternet)).toBeTruthy();
      expect(screen.getByRole('button', { name: strings.reader.save })).toBeEnabled();
    } finally {
      jest.useRealTimers();
    }
  });

  it('opens the word in PONS', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue();
    await renderApp(memoryData({ library, dictionary }), '/reader/text');
    await fireEvent.press(await screen.findByText('wartet'));
    await fireEvent.press(await screen.findByRole('link', { name: strings.word.openInPons }));
    expect(open).toHaveBeenCalledWith('https://en.pons.com/translate/german-english/warten');
  });

  it('lets the user write a meaning when the dictionary does not know the word', async () => {
    await renderApp(memoryData({ library, dictionary }), '/reader/text');
    await fireEvent.press(await screen.findByText('Bus'));
    expect(await screen.findByLabelText(strings.reader.meaningLabel)).toBeTruthy();
    expect(screen.queryByText(strings.word.needsInternet)).toBeNull();
  });
});

it('corrects the saved word when it is edited and saved again in the same sheet', async () => {
  const data = memoryData();
  await renderApp(data, URL);
  await fireEvent.press(await screen.findByText('Bahnhof'));
  await fireEvent.press(await screen.findByRole('button', { name: strings.reader.save }));
  await screen.findByRole('button', { name: strings.reader.saved });

  await fireEvent.changeText(screen.getByLabelText(strings.reader.meaningLabel), 'istasyon');
  await fireEvent.press(screen.getByRole('button', { name: strings.reader.save }));
  await screen.findByRole('button', { name: strings.reader.saved });
  expect((await data.words.list()).map((word) => word.meaning)).toEqual(['istasyon']);
});

it('says so when saving fails, and lets the user try again', async () => {
  const data = memoryData();
  data.words.put = () => Promise.reject(new Error('disk full'));
  await renderApp(data, URL);
  await fireEvent.press(await screen.findByText('Bahnhof'));
  await fireEvent.press(await screen.findByRole('button', { name: strings.reader.save }));
  expect(await screen.findByText(strings.reader.saveFailed)).toBeTruthy();
  expect(screen.getByRole('button', { name: strings.reader.save })).toBeEnabled();
});

it('re-renders only the tapped word, not the whole text', async () => {
  await renderApp(memoryData(), URL);
  const word = await screen.findByText('Bahnhof');
  mockTokenRendered.mockClear();
  await fireEvent.press(word);
  expect(mockTokenRendered.mock.calls).toEqual([['Bahnhof']]);
});

it('explains when the text does not exist', async () => {
  await renderApp(memoryData(), '/reader/unknown');
  expect(await screen.findByText(strings.reader.missing)).toBeTruthy();
});
