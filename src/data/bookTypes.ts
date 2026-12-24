/** The owner's own books, and what Heft's server knows about them. */
import type { Glossary, Session, Visibility } from './types';

/** `page` is where the user stopped reading, from 0, and `pageAt` when that was. 0 is never. */
export interface Book {
  id: string;
  title: string;
  pages: number;
  /** In bytes, with its glossary. */
  size: number;
  /** Milliseconds since 1970. */
  addedAt: number;
  page: number;
  pageAt: number;
}

export interface BookRights {
  source: string;
  license: string;
  visibility: Visibility;
}

export interface ListedBook extends Book, BookRights {
  /** Whether its pages are here. If not, only Heft's server has them. */
  onDevice: boolean;
}

export interface BookContents {
  /** The PDF. */
  file: ArrayBuffer;
  glossary: Glossary;
}

/** The books on this device. */
export interface BookStore {
  /** Newest first. */
  list(): Promise<ListedBook[]>;
  /** Keeps the page that was read last, when the book is known already. */
  add(book: Book, contents: BookContents): Promise<void>;
  /** Takes over the server's list. A book is only deleted when it is one of `known`. */
  update(books: Book[], known: string[]): Promise<void>;
  open(id: string): Promise<BookContents | null>;
  setPage(id: string, page: number, at: number): Promise<void>;
  /** Makes room on this device. The book stays on the server. */
  removeFile(id: string): Promise<void>;
}

export interface Shelf {
  books: Book[];
  /** In bytes, of the `room` for all books. */
  used: number;
  room: number;
}

/** Every form of the German words, in small letters, with its place in `words`: [base form, short meaning]. */
export interface WordForms {
  words: [string, string][];
  /** Two places are for the form with a small letter, and as a noun. */
  forms: Record<string, number | [number, number]>;
}

export interface TransferOptions {
  signal?: AbortSignal;
  /** From 0 to 1. */
  onProgress?: (part: number) => void;
}

/** The books on Heft's server. Its calls throw a `ServerError`. */
export interface Bookshelf {
  /** `places` is where this device stopped reading. The latest place of each book wins. */
  list(session: Session, places: { id: string; page: number; at: number }[], signal?: AbortSignal): Promise<Shelf>;
  /** Resolves to the book with its real size. Sending the same book again adds no second one. */
  upload(session: Session, book: Book, contents: BookContents, options?: TransferOptions): Promise<Book>;
  download(session: Session, book: Book, options?: TransferOptions): Promise<BookContents>;
  /** Gone for good, on every device. */
  delete(session: Session, id: string): Promise<void>;
  forms(session: Session, signal?: AbortSignal): Promise<WordForms>;
}
