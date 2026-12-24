import { act, fireEvent, screen } from '@testing-library/react-native';

import type { Book, BookContents, TextRange } from '@/data';
import { sentenceStrings } from '@/features/sentences';
import { strings as shared } from '@/shared/strings';
import { memoryData, renderApp } from '@/testing';

import { strings } from '../strings';
import type { BookTextProps } from './BookText';

let mockText: BookTextProps;
jest.mock('./BookText', () => ({
  BookText: (props: BookTextProps) => {
    mockText = props;
    return null;
  },
}));
/** Stands in for the browser, which knows what the finger marked. */
let mockMark: (range: TextRange | null) => void;
jest.mock('../../sentences/hooks/useSelectedRange', () => ({
  useSelectedRange: () => {
    const { useState } = jest.requireActual('react');
    const [range, setRange] = useState(null);
    mockMark = setRange;
    return { range, clear: () => setRange(null) };
  },
  isMarking: () => false,
}));

const book: Book = { id: 'a', title: 'Der Zug', pages: 3, size: 9, addedAt: 1, page: 0, pageAt: 100 };
const contents: BookContents = {
  parts: [
    { page: 0, kind: 'heading', text: 'Am Bahnhof' },
    { page: 0, kind: 'text', text: 'Er wartet lange.' },
    { page: 1, kind: 'picture', picture: 0, width: 10, height: 10 },
    { page: 1, kind: 'text', text: 'Dann kommt der Zug.' },
  ],
  pictures: [new ArrayBuffer(1)],
  glossary: {},
};
const open = async () => {
  const data = memoryData({ books: [{ book, onDevice: true, contents }] });
  await renderApp(data, '/book/a');
  await screen.findByRole('button', { name: strings.original });
  return data;
};
const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));

it('keeps what was marked in a book, also over a picture, and colors it', async () => {
  const data = await open();
  await act(async () => mockMark({ start: { part: 1, offset: 4 }, end: { part: 3, offset: 9 } }));
  // The button takes the place of the page numbers, so that the text does not move.
  expect(screen.queryByLabelText(strings.spokenPlace(1, 3))).toBeNull();
  await press(sentenceStrings.add);
  await press(sentenceStrings.add);

  const mark = { textId: 'a', color: 'yellow', start: { part: 1, offset: 3 }, end: { part: 3, offset: 10 } };
  expect(await data.sentences.list()).toMatchObject([{ text: 'wartet lange. Dann kommt', from: 'Der Zug', mark }]);
  expect(mockText.marks.get(1)).toEqual([{ start: 3, end: Infinity, color: 'yellow' }]);
  expect(mockText.marks.get(3)).toEqual([{ start: 0, end: 10, color: 'yellow' }]);
  expect(await screen.findByLabelText(strings.spokenPlace(1, 3))).toBeTruthy();
});

it('colors a word of a book only when the user picks a color', async () => {
  const data = await open();
  const tokens = [{ text: 'Er', isWord: true, sentence: 0 }, { text: ' ', isWord: false, sentence: 0 }, { text: 'wartet', isWord: true, sentence: 0 }];
  await act(async () => mockText.onSelect({ part: 1, tokens, token: 2 }));
  expect(await screen.findByRole('radio', { name: sentenceStrings.noColor })).toBeChecked();
  await fireEvent.press(screen.getByRole('radio', { name: sentenceStrings.colors.blue }));
  await press(shared.reader.save);
  await screen.findByRole('button', { name: shared.reader.saved });
  expect(await data.words.list()).toMatchObject([
    { marks: [{ textId: 'a', color: 'blue', start: { part: 1, offset: 3 }, end: { part: 1, offset: 9 } }] },
  ]);
  expect(mockText.marks.get(1)).toEqual([{ start: 3, end: 9, color: 'blue' }]);
});
