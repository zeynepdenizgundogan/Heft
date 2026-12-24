import type { Request } from '@playwright/test';

import type { Book, Glossary } from '../src/data';

interface Kept {
  book: Book;
  glossary: Glossary;
  pieces: Buffer[];
}

export type Books = Map<string, Kept>;

const FORMS = {
  words: [['fahren', 'to go'], ['der Bahnhof', 'train station'], ['das Ende', 'end']],
  forms: { fährt: 0, bahnhof: 1, ende: 2 },
};

/** Plays the part of `worker/src/books.ts`. Null for other paths. */
export function answerBooks(books: Books, request: Request, path: string): { json?: unknown; body?: Buffer } | null {
  if (path === '/forms') return { json: FORMS };
  if (path === '/books') {
    for (const { id, page, at } of request.postDataJSON().places) {
      const kept = books.get(id);
      if (kept && at > kept.book.pageAt) kept.book = { ...kept.book, page, pageAt: at };
    }
    const list = [...books.values()].map(({ book }) => book);
    return { json: { books: list, used: list.reduce((sum, { size }) => sum + size, 0), room: 4_500_000_000 } };
  }
  const [, id, part] = /^\/books\/([^/]+)(?:\/(\w+))?$/.exec(path) ?? [];
  if (id === undefined) return null;
  if (part === undefined) {
    const { glossary, ...book } = request.postDataJSON();
    books.set(id, { book: { ...book, page: 0, pageAt: 0 }, glossary, pieces: [] });
    return { json: {} };
  }
  if (part === 'delete') {
    books.delete(id);
    return { json: {} };
  }
  const kept = books.get(id)!;
  if (part === 'glossary') return { json: kept.glossary };
  if (request.method() === 'GET') return { body: kept.pieces[Number(part)]! };
  kept.pieces[Number(part)] = request.postDataBuffer()!;
  return { json: {} };
}
