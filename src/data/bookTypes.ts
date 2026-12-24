/** The owner's own books, and what Heft's server knows about them. */
import type { Glossary, Session, Visibility } from './types';

/** `page` is where the user stopped reading, from 0, and `pageAt` when that was. 0 is never. */
export interface Book {
  id: string;
  title: string;
  pages: number;
  /** In bytes, on Heft's server. */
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

/** A piece of a book, in the order to read it. `page` is where it begins in the PDF, from 0. */
export type BookPart = { page: number } & (
  | { kind: 'heading'; text: string }
  /** `turns` are the pages that begin inside of it, and how many of its words come before. */
  | { kind: 'text'; text: string; turns?: { page: number; word: number }[] }
  /**
   * `picture` is its place in `pictures`. The size is in pixels. With `lines` it is a whole page that stays
   * as it was printed, and they are where its words are.
   */
  | { kind: 'picture'; picture: number; width: number; height: number; lines?: PrintedLine[] }
);

/** All numbers are widths of the page. `bottom` is the line the letters stand on. */
export interface PrintedLine {
  text: string;
  left: number;
  right: number;
  bottom: number;
  height: number;
}

/** What Heft read from a PDF. This is what a device keeps. */
export interface BookContents {
  parts: BookPart[];
  /** JPEG files. */
  pictures: ArrayBuffer[];
  glossary: Glossary;
}

/** What Heft's server keeps: also the PDF itself. */
export interface PackedBook extends BookContents {
  file: ArrayBuffer;
}

/** A book from before Heft had a reader. Its PDF still has to be read. */
export interface UnreadBook {
  file: ArrayBuffer;
  glossary: Glossary;
}

/** The PDF of a book on Heft's server. Only the pieces that are read come here. */
export interface OriginalFile {
  length: number;
  read(start: number, end: number): Promise<ArrayBuffer>;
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
  upload(session: Session, book: Book, contents: PackedBook, options?: TransferOptions): Promise<Book>;
  download(session: Session, book: Book, options?: TransferOptions): Promise<BookContents | UnreadBook>;
  original(session: Session, book: Book, signal?: AbortSignal): Promise<OriginalFile>;
  /** Gone for good, on every device. */
  delete(session: Session, id: string): Promise<void>;
  forms(session: Session, signal?: AbortSignal): Promise<WordForms>;
}
