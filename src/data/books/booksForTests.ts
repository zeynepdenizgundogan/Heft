/** Books in memory, on this device and on Heft's server. */
import { ServerError, type Book, type BookContents, type Bookshelf, type BookStore } from '../types';

export interface BookForTests {
  book: Book;
  onDevice?: boolean;
}

const EMPTY: BookContents = { file: new ArrayBuffer(3), glossary: {} };

export function booksForTests(initial: BookForTests[], server: Partial<Bookshelf> = {}) {
  let here = new Map(initial.map(({ book, onDevice = false }) => [book.id, { book, contents: onDevice ? EMPTY : null }]));
  const there = new Map(initial.map(({ book }) => [book.id, { book, contents: EMPTY }]));
  const books: BookStore = {
    list: async () =>
      [...here.values()]
        .map(({ book, contents }) => ({ ...book, onDevice: contents !== null }))
        .sort((a, b) => b.addedAt - a.addedAt),
    add: async (book, contents) => void here.set(book.id, { book, contents }),
    update: async (list) => {
      here = new Map(list.map((book) => [book.id, { book, contents: here.get(book.id)?.contents ?? null }]));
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
    upload: async (_session, book, contents) => void there.set(book.id, { book, contents }),
    download: async (_session, { id }) => {
      const entry = there.get(id);
      if (!entry) throw new ServerError('gone');
      return entry.contents;
    },
    delete: async (_session, id) => void there.delete(id),
    forms: async () => ({ words: [['der Zug', 'train']], forms: { zug: 0, zügen: 0 } }),
    ...server,
  };
  return { books, bookshelf };
}
