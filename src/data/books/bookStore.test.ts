import 'fake-indexeddb/auto';

import type { Book, BookContents } from '../types';
import { BOOK_RIGHTS } from './bookRights';
import { openBookStore } from './indexedDbBookStore';
import { refreshBooks } from './refreshBooks';

const SESSION = { email: 'owner@example.com', token: 'secret' };
const book = (id: string, more: Partial<Book> = {}): Book => ({
  id, title: `Book ${id}`, pages: 9, size: 3, addedAt: 1, page: 0, pageAt: 0, ...more,
});
const contents: BookContents = {
  parts: [{ page: 0, kind: 'text', text: 'Der Zug.' }],
  pictures: [new Uint8Array([1, 2, 3]).buffer],
  glossary: { Zug: { word: 'der Zug', meaning: 'train' } },
};
let count = 0;
const store = () => openBookStore(`books-${count++}`);

it('keeps a book on this device until its download is removed', async () => {
  const books = store();
  await books.add(book('a'), contents);
  await books.update([book('a'), book('b', { addedAt: 2 })], ['a']);
  expect(await books.list()).toEqual([
    { ...book('b', { addedAt: 2 }), ...BOOK_RIGHTS, onDevice: false },
    { ...book('a'), ...BOOK_RIGHTS, onDevice: true },
  ]);
  const open = await books.open('a');
  expect([...new Uint8Array(open!.pictures[0]!)]).toEqual([1, 2, 3]);
  expect(open!.parts).toEqual(contents.parts);
  expect(open!.glossary).toEqual(contents.glossary);

  await books.removeFile('a');
  expect(await books.open('a')).toBeNull();
  expect((await books.list()).map(({ id, onDevice }) => [id, onDevice])).toEqual([['b', false], ['a', false]]);
});

it('deletes a book that was deleted on another device, but not one that was added meanwhile', async () => {
  const books = store();
  await books.add(book('a'), contents);
  await books.add(book('new'), contents);
  await books.update([], ['a']);
  expect((await books.list()).map(({ id }) => id)).toEqual(['new']);
  expect(await books.open('a')).toBeNull();
});

it('remembers the page that was read last, here or elsewhere', async () => {
  const books = store();
  await books.add(book('a'), contents);
  await books.setPage('a', 4, 200);
  await books.setPage('gone', 4, 200);
  await books.update([book('a', { page: 2, pageAt: 100 })], ['a']);
  expect(await books.list()).toMatchObject([{ id: 'a', page: 4, pageAt: 200 }]);
  await books.update([book('a', { page: 7, pageAt: 300 })], ['a']);
  expect(await books.list()).toMatchObject([{ id: 'a', page: 7, pageAt: 300 }]);
});

it('keeps a newer page when the download of a book ends', async () => {
  const books = store();
  await books.update([book('a')], []);
  await books.setPage('a', 4, 200);
  await books.add(book('a'), contents);
  expect(await books.list()).toMatchObject([{ page: 4, pageAt: 200, onDevice: true, visibility: 'personal' }]);
});

it('tells the server where the user stopped, and takes over its books', async () => {
  const books = store();
  await books.add(book('a'), contents);
  await books.add(book('unread'), contents);
  await books.setPage('a', 4, 200);
  const list = jest.fn(async () => ({ books: [book('a', { page: 4, pageAt: 200 })], used: 3, room: 10 }));
  expect(await refreshBooks(books, { list }, SESSION)).toMatchObject({ used: 3, room: 10 });
  expect(list).toHaveBeenCalledWith(SESSION, [{ id: 'a', page: 4, at: 200 }], undefined);
  expect((await books.list()).map(({ id }) => id)).toEqual(['a']);
});

it('forgets the downloads from before the reader, but not the list', async () => {
  const name = `books-${count++}`;
  await new Promise<void>((resolve) => {
    const request = indexedDB.open(name, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('books', { keyPath: 'id' }).put(book('a', { page: 4, pageAt: 200 }));
      request.result.createObjectStore('files').put({ file: new ArrayBuffer(3), glossary: {} }, 'a');
    };
    request.onsuccess = () => {
      request.result.close();
      resolve();
    };
  });
  const books = openBookStore(name);
  expect(await books.list()).toMatchObject([{ id: 'a', page: 4, onDevice: false }]);
  expect(await books.open('a')).toBeNull();
});
