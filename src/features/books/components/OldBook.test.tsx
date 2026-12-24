import { fireEvent, screen } from '@testing-library/react-native';

import type { Book } from '@/data';
import { memoryData, renderApp } from '@/testing';

import type { readBook, Reading } from '../pdf/readBook';
import { strings } from '../strings';

let mockRead: typeof readBook;
jest.mock('../pdf/readBook', () => ({
  readBook: (...args: Parameters<typeof readBook>) => mockRead(...args),
}));

const READING: Reading = { pages: 1, parts: [{ page: 0, kind: 'text', text: 'Der Zug kommt.' }], pictures: [] };
const book: Book = { id: 'a', title: 'Book', pages: 64, size: 9, addedAt: 1, page: 0, pageAt: 0 };
const glossary = { Zug: { word: 'der Zug', meaning: 'train' } };

/** A book that was added before Heft had a reader: the server has only its PDF and glossary. */
async function download() {
  const data = memoryData({ books: [{ book }], bookshelf: { download: async () => ({ file: new ArrayBuffer(3), glossary }) } });
  await renderApp(data, '/book/a');
  await fireEvent.press(await screen.findByRole('button', { name: strings.downloadIt }));
  return data;
}

it('is read when it is downloaded', async () => {
  mockRead = async () => READING;
  const data = await download();
  expect(await screen.findByLabelText(strings.spokenPlace(1, 64))).toBeTruthy();
  expect(await data.books!.open('a')).toEqual({ parts: READING.parts, pictures: [], glossary });
});

it('has no printed pages, because the colors in it are at places of the text', async () => {
  let printed: boolean | undefined;
  mockRead = async (_file, options) => {
    printed = options?.printed;
    return READING;
  };
  await download();
  expect(await screen.findByLabelText(strings.spokenPlace(1, 64))).toBeTruthy();
  expect(printed).toBe(false);
});

it('says when it can’t be read, and not that the device is full', async () => {
  mockRead = async () => Promise.reject(new Error('Not a PDF'));
  await download();
  expect(await screen.findByText(strings.unreadable)).toBeTruthy();
});
