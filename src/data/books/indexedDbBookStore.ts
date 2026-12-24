import { committed, result } from '../indexeddb/repositories';
import type { Book, BookContents, BookStore } from '../types';
import { BOOK_RIGHTS } from './bookRights';

type OpenStore = (name: 'books' | 'files') => IDBObjectStore;

function open(name: string): Promise<IDBDatabase> {
  const request = indexedDB.open(name, 2);
  request.onupgradeneeded = ({ oldVersion }) => {
    if (oldVersion === 0) request.result.createObjectStore('books', { keyPath: 'id' });
    // The first version kept PDFs. The server still has them, so they are downloaded again.
    else request.result.deleteObjectStore('files');
    request.result.createObjectStore('files');
  };
  return result(request);
}

/** The books have a database of their own, apart from the words and episodes. */
export function openBookStore(name: string): BookStore {
  /** Opens a connection for each operation, as for words and episodes. */
  async function run<T>(mode: IDBTransactionMode, task: (store: OpenStore) => Promise<T>): Promise<T> {
    const db = await open(name);
    try {
      const transaction = db.transaction(['books', 'files'], mode);
      const done = committed(transaction);
      const value = await task((store) => transaction.objectStore(store));
      await done;
      return value;
    } finally {
      db.close();
    }
  }
  /** Puts a book into the list. Its page is the one that was read last, here or elsewhere. */
  async function putBook(store: OpenStore, book: Book) {
    const here = await result<Book | undefined>(store('books').get(book.id));
    const { page, pageAt } = here && here.pageAt > book.pageAt ? here : book;
    store('books').put({ ...book, page, pageAt });
  }
  const allBooks = (store: OpenStore) => result<Book[]>(store('books').getAll());

  return {
    async list() {
      const [books, files] = await run('readonly', (store) =>
        Promise.all([allBooks(store), result(store('files').getAllKeys())]),
      );
      return books
        .map((book) => ({ ...book, ...BOOK_RIGHTS, onDevice: files.includes(book.id) }))
        .sort((a, b) => b.addedAt - a.addedAt);
    },
    add: (book, contents) =>
      run('readwrite', async (store) => {
        await putBook(store, book);
        store('files').put(contents, book.id);
      }),
    update: (books, known) =>
      run('readwrite', async (store) => {
        for (const book of books) await putBook(store, book);
        const kept = new Set(books.map(({ id }) => id));
        for (const id of known.filter((id) => !kept.has(id))) {
          store('books').delete(id);
          store('files').delete(id);
        }
      }),
    open: async (id) =>
      (await run('readonly', (store) => result<BookContents | undefined>(store('files').get(id)))) ?? null,
    setPage: (id, page, pageAt) =>
      run('readwrite', async (store) => {
        const book = await result<Book | undefined>(store('books').get(id));
        if (book) store('books').put({ ...book, page, pageAt });
      }),
    removeFile: (id) => run('readwrite', async (store) => void store('files').delete(id)),
  };
}
