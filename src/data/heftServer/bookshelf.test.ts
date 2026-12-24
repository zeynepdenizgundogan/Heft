import type { Book } from '../types';
import { createAsk, SERVER } from './ask';
import { createBookshelf, PIECE } from './bookshelf';

const SESSION = { email: 'owner@example.com', token: 'secret' };
const book: Book = { id: 'a', title: 'Der Zug', pages: 2, size: PIECE + 2, addedAt: 1, page: 0, pageAt: 0 };
const glossary = { Zug: { word: 'der Zug', meaning: 'train' } };

/** A server that keeps what it gets. */
function serve(refuse?: { path: string; problem: string }) {
  const kept = new Map<string, unknown>();
  const request = async (url: string, { method, body }: RequestInit) => {
    const path = url.slice(SERVER.length);
    if (path === refuse?.path) return { ok: false, json: async () => ({ problem: refuse.problem }) };
    if (method === 'POST') kept.set(path, typeof body === 'string' ? JSON.parse(body) : body);
    return {
      ok: true,
      json: async () => (path === '/books/a/glossary' ? glossary : {}),
      arrayBuffer: async () => kept.get(path),
    };
  };
  return { kept, shelf: createBookshelf(createAsk(request as unknown as typeof fetch)) };
}

it('sends a book in pieces and puts it together again', async () => {
  const { kept, shelf } = serve();
  const file = new Uint8Array(book.size).map((_, index) => index % 251).buffer;
  const sent: number[] = [];
  await shelf.upload(SESSION, book, { file, glossary }, { onProgress: (part) => sent.push(part) });
  expect(kept.get('/books/a')).toEqual({ id: 'a', title: 'Der Zug', pages: 2, size: PIECE + 2, addedAt: 1, glossary });
  expect((kept.get('/books/a/1') as ArrayBuffer).byteLength).toBe(2);
  expect(sent).toHaveLength(2);
  expect(sent[1]).toBe(1);

  const back = await shelf.download(SESSION, book);
  expect(Buffer.from(back.file).equals(Buffer.from(file))).toBe(true);
  expect(back.glossary).toEqual(glossary);
});

it('sends nothing of a book that does not fit', async () => {
  const { kept, shelf } = serve({ path: '/books/a', problem: 'full' });
  const contents = { file: new ArrayBuffer(book.size), glossary };
  await expect(shelf.upload(SESSION, book, contents)).rejects.toMatchObject({ problem: 'full' });
  expect(kept.size).toBe(0);
});
