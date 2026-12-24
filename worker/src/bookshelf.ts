import { DurableObject } from 'cloudflare:workers';

import type { Env } from './env';

/** A row of the database holds at most 2 MB, so a book is kept in pieces of this size. */
export const PIECE = 1_000_000;
/** Cloudflare gives 5 GB in total. The rest is for words, sentences and transcripts. */
export const ROOM = 4_500_000_000;

/** `glossary` has the words of the book with their base form and short meaning. */
export interface NewBook {
  id: string;
  title: string;
  pages: number;
  size: number;
  addedAt: number;
  glossary: object;
}

/** Where the owner stopped reading, and when that was. */
export interface Place {
  id: string;
  page: number;
  at: number;
}

type Listed = Omit<NewBook, 'glossary'> & { page: number; pageAt: number };

/** The owner's books. A deleted one leaves nothing behind. */
export class Bookshelf extends DurableObject<Env> {
  private sql = this.ctx.storage.sql;

  constructor(state: DurableObjectState, env: Env) {
    super(state, env);
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS books (
        id TEXT PRIMARY KEY, title TEXT, pages INTEGER, size INTEGER, addedAt INTEGER, glossary TEXT,
        page INTEGER DEFAULT 0, pageAt INTEGER DEFAULT 0, complete INTEGER DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS pieces (book TEXT, number INTEGER, data BLOB, PRIMARY KEY (book, number));
    `);
  }

  async list(places: Place[]): Promise<{ books: Listed[]; used: number; room: number }> {
    for (const { id, page, at } of places) {
      this.sql.exec('UPDATE books SET page = ?1, pageAt = ?2 WHERE id = ?3 AND pageAt < ?2', page, at, id);
    }
    const books = this.sql.exec<Listed & Record<string, SqlStorageValue>>(
      'SELECT id, title, pages, size, addedAt, page, pageAt FROM books WHERE complete ORDER BY addedAt DESC',
    );
    return { books: books.toArray(), used: this.used(), room: ROOM };
  }

  /** Makes room for a book whose pieces come next. Resolves to false when there is none. */
  async start({ id, title, pages, size, addedAt, glossary }: NewBook): Promise<boolean> {
    // The owner adds one book at a time, so an unfinished one was given up.
    const unfinished = this.sql.exec<{ id: string }>('SELECT id FROM books WHERE NOT complete').toArray();
    await Promise.all(unfinished.map((book) => this.delete(book.id)));
    if (this.used() + size > ROOM) return false;
    this.sql.exec(
      'INSERT OR IGNORE INTO books (id, title, pages, size, addedAt, glossary) VALUES (?, ?, ?, ?, ?, ?)',
      id,
      title,
      pages,
      size,
      addedAt,
      JSON.stringify(glossary),
    );
    return true;
  }

  async put(id: string, number: number, data: ArrayBuffer): Promise<'kept' | 'gone' | 'wrong'> {
    const [book] = this.sql.exec<{ size: number }>('SELECT size FROM books WHERE id = ?', id);
    if (!book) return 'gone';
    if (data.byteLength !== Math.min(PIECE, book.size - number * PIECE)) return 'wrong';
    this.sql.exec('INSERT OR REPLACE INTO pieces VALUES (?, ?, ?)', id, number, data);
    this.sql.exec(
      'UPDATE books SET complete = 1 WHERE id = ?1 AND (SELECT COUNT(*) FROM pieces WHERE book = ?1) = ?2',
      id,
      Math.ceil(book.size / PIECE),
    );
    return 'kept';
  }

  async piece(id: string, number: number): Promise<ArrayBuffer | null> {
    const [row] = this.sql.exec<{ data: ArrayBuffer }>(
      'SELECT data FROM pieces WHERE book = ? AND number = ?',
      id,
      number,
    );
    return row?.data ?? null;
  }

  async glossary(id: string): Promise<string | null> {
    const [row] = this.sql.exec<{ glossary: string }>('SELECT glossary FROM books WHERE id = ?', id);
    return row?.glossary ?? null;
  }

  async delete(id: string): Promise<void> {
    this.sql.exec('DELETE FROM pieces WHERE book = ?', id);
    this.sql.exec('DELETE FROM books WHERE id = ?', id);
  }

  /** Also the room that was promised to a book on its way. */
  private used(): number {
    return this.sql.exec<{ used: number }>('SELECT IFNULL(SUM(size), 0) AS used FROM books').one().used;
  }
}
