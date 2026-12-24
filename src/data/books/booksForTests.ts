/** Books in memory, on this device and on Heft's server. */
import { ServerError, type Book, type BookContents, type Bookshelf, type BookStore, type PackedBook } from '../types';
import { BOOK_RIGHTS } from './bookRights';

export interface BookForTests {
  book: Book;
  onDevice?: boolean;
  contents?: BookContents;
}

const STORY: PackedBook = {
  parts: [
    { page: 0, kind: 'heading', text: 'Der Zug' },
    { page: 0, kind: 'text', text: 'Der Zug kommt.' },
  ],
  pictures: [],
  glossary: {},
  file: new ArrayBuffer(3),
};

export function booksForTests(initial: BookForTests[], server: Partial<Bookshelf> = {}) {
  const here = new Map<string, { book: Book; contents: BookContents | null }>(
    initial.map(({ book, onDevice = false, contents = STORY }) => [book.id, { book, contents: onDevice ? contents : null }]),
  );
  const there = new Map(initial.map(({ book }) => [book.id, { book, contents: STORY }]));
  const books: BookStore = {
    list: async () =>
      [...here.values()]
        .map(({ book, contents }) => ({ ...book, ...BOOK_RIGHTS, onDevice: contents !== null }))
        .sort((a, b) => b.addedAt - a.addedAt),
    add: async (book, contents) => void here.set(book.id, { book, contents }),
    update: async (list, known) => {
      for (const book of list) {
        const old = here.get(book.id);
        const { page, pageAt } = old && old.book.pageAt > book.pageAt ? old.book : book;
        here.set(book.id, { book: { ...book, page, pageAt }, contents: old?.contents ?? null });
      }
      for (const id of known) if (!list.some((book) => book.id === id)) here.delete(id);
    },
    open: async (id) => here.get(id)?.contents ?? null,
    setPage: async (id, page, pageAt) => {
      const entry = here.get(id);
      if (entry) here.set(id, { ...entry, book: { ...entry.book, page, pageAt } });
    },
    removeFile: async (id) => {
      const entry = here.get(id);
      if (entry) here.set(id, { ...entry, contents: null });
    },
  };
  const bookshelf: Bookshelf = {
    list: async (_session, places) => {
      for (const { id, page, at } of places) {
        const entry = there.get(id);
        if (entry && at > entry.book.pageAt) there.set(id, { ...entry, book: { ...entry.book, page, pageAt: at } });
      }
      const list = [...there.values()].map(({ book }) => book);
      return { books: list, used: list.reduce((sum, { size }) => sum + size, 0), room: 4_500_000_000 };
    },
    upload: async (_session, book, contents) => {
      const added = { ...book, size: contents.file.byteLength };
      there.set(book.id, { book: added, contents });
      return added;
    },
    download: async (_session, { id }) => {
      const entry = there.get(id);
      if (!entry) throw new ServerError('gone');
      const { file: _, ...contents } = entry.contents;
      return contents;
    },
    original: async (_session, { id }) => {
      const { file } = there.get(id)!.contents;
      return { length: file.byteLength, read: async (start, end) => file.slice(start, end) };
    },
    delete: async (_session, id) => void there.delete(id),
    forms: async () => ({ words: [['der Zug', 'train']], forms: { zug: 0, zügen: 0 } }),
    ...server,
  };
  return { books, bookshelf };
}
