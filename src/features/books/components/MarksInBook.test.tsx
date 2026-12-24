import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import type { ComponentProps } from 'react';

import type { Book, BookContents, SavedSentence, Shelf } from '@/data';
import { sentenceStrings, type MarkingArea } from '@/features/sentences';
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
type AreaProps = ComponentProps<typeof MarkingArea>;
let mockArea: AreaProps;
jest.mock('@/features/sentences', () => ({
  ...jest.requireActual('@/features/sentences'),
  MarkingArea: (props: AreaProps) => {
    mockArea = props;
    return props.children;
  },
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
const open = async (sentences: SavedSentence[] = []) => {
  const data = memoryData({ books: [{ book, onDevice: true, contents }], sentences });
  await renderApp(data, '/book/a');
  await screen.findByRole('button', { name: strings.original });
  return data;
};
const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));

it('offers its text for marking, and shows the colors of what was kept', async () => {
  const mark = { textId: 'a', color: 'green' as const, start: { part: 1, offset: 3 }, end: { part: 3, offset: 10 } };
  await open([{ id: 's', createdAt: 1, text: 'wartet lange. Dann kommt', from: 'Der Zug', mark }]);
  // A picture has no words, but counts as a part.
  const parts = ['Am Bahnhof', 'Er wartet lange.', '', 'Dann kommt der Zug.'];
  expect(mockArea).toMatchObject({ textId: 'a', from: 'Der Zug', parts });
  await waitFor(() => expect(mockText.marks.get(1)).toEqual([{ start: 3, end: Infinity, color: 'green' }]));
  expect(mockText.marks.get(3)).toEqual([{ start: 0, end: 10, color: 'green' }]);
});

it('does not take a sentence away when another device went on', async () => {
  let answer: (shelf: Shelf) => void = () => {};
  const list = () => new Promise<Shelf>((resolve) => (answer = resolve));
  await renderApp(memoryData({ books: [{ book, onDevice: true, contents }], bookshelf: { list } }), '/book/a');
  await screen.findByRole('button', { name: strings.original });
  await act(async () => mockArea.onMarking?.(true));
  await act(async () => answer({ books: [{ ...book, page: 2, pageAt: 200 }], used: 9, room: 99 }));
  expect(mockText.firstPage).toBe(0);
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
