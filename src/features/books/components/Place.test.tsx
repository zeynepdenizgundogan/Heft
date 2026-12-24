import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';

import type { Book, Shelf } from '@/data';
import { strings as shared } from '@/shared/strings';
import { memoryData, renderApp } from '@/testing';

import { strings } from '../strings';
import type { BookPagesProps } from './BookPages';

jest.mock('./BookPages', () => {
  const { Text } = jest.requireActual('react-native');
  return {
    BookPages: ({ firstPage, onTurn, onSelect }: BookPagesProps) => (
      <>
        <Text onPress={() => onTurn(10)}>{`opened at ${firstPage}`}</Text>
        <Text onPress={() => onSelect({ page: 9, tokens: [{ text: 'Zug', isWord: true, sentence: 0 }], token: 0 })}>Zug</Text>
      </>
    ),
  };
});

const book: Book = { id: 'a', title: 'Book', pages: 64, size: 9, addedAt: 1, page: 9, pageAt: 100 };
const place = (page: number) => screen.findByLabelText(strings.spokenPlace(page, 64));
const shelf = (more: Partial<Book>): Shelf => ({ books: [{ ...book, ...more }], used: 9, room: 99 });

/** The server answers when the test wants it. */
async function openWith(): Promise<(answer: Shelf) => Promise<void>> {
  let answer: (value: Shelf) => void = () => {};
  const list = () => new Promise<Shelf>((resolve) => (answer = resolve));
  await renderApp(memoryData({ books: [{ book, onDevice: true }], bookshelf: { list } }), '/book/a');
  await place(10);
  return (value) => act(async () => answer(value));
}

it('goes on where another device stopped', async () => {
  const answer = await openWith();
  await answer(shelf({ page: 49, pageAt: 200 }));
  await place(50);
  expect(screen.getByText('opened at 49')).toBeTruthy();
});

it('does not take a page turned before the server answered for newer', async () => {
  const answer = await openWith();
  await fireEvent.press(screen.getByText('opened at 9'));
  await place(11);
  await answer(shelf({ page: 49, pageAt: 200 }));
  await place(50);
});

it('stays on the page when this device was the last', async () => {
  const answer = await openWith();
  await fireEvent.press(screen.getByText('opened at 9'));
  await answer(shelf({}));
  await place(11);
  expect(screen.getByText('opened at 9')).toBeTruthy();
});

it('keeps the turned page without internet', async () => {
  const { ServerError } = jest.requireActual('@/data');
  const list = async () => Promise.reject(new ServerError('offline'));
  const data = memoryData({ books: [{ book, onDevice: true }], bookshelf: { list } });
  await renderApp(data, '/book/a');
  await fireEvent.press(await screen.findByText('opened at 9'));
  await waitFor(async () => expect(await data.books!.list()).toMatchObject([{ page: 10 }]), { timeout: 3000 });
});

it('keeps a word, and offers no color as long as a book can’t show it', async () => {
  const data = memoryData({ books: [{ book, onDevice: true }] });
  await renderApp(data, '/book/a');
  await fireEvent.press(await screen.findByText('Zug'));
  const save = await screen.findByRole('button', { name: shared.reader.save });
  expect(screen.queryAllByRole('radio')).toEqual([]);
  await fireEvent.press(save);
  await waitFor(async () => expect(await data.words.list()).toMatchObject([{ word: 'Zug', textId: 'a' }]));
});
