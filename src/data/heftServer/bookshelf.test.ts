import type { Book, PackedBook } from '../types';
import { createAsk, SERVER } from './ask';
import { createBookshelf, PIECE } from './bookshelf';

const SESSION = { email: 'owner@example.com', token: 'secret' };
const book: Book = { id: 'a', title: 'Der Zug', pages: 2, size: 0, addedAt: 1, page: 0, pageAt: 0 };
const packed: PackedBook = {
  parts: [{ page: 0, kind: 'text', text: 'Der Zug.' }],
  pictures: [new Uint8Array([7, 8]).buffer],
  glossary: { Zug: { word: 'der Zug', meaning: 'train' } },
  file: new Uint8Array(PIECE).map((_, index) => index % 251).buffer,
};

/** A server that keeps what it gets. */
function serve({ complete = false, problem = '' } = {}) {
  const kept = new Map<string, unknown>();
  const request = async (url: string, { method, body }: RequestInit) => {
    const path = url.slice(SERVER.length);
    if (problem) return { ok: false, json: async () => ({ problem }) };
    if (method === 'POST') kept.set(path, typeof body === 'string' ? JSON.parse(body) : body);
    return { ok: true, json: async () => ({ complete }), arrayBuffer: async () => kept.get(path) };
  };
  return { kept, shelf: createBookshelf(createAsk(request as unknown as typeof fetch)) };
}

it('sends a book in pieces, and gets back what is read of it, and its PDF', async () => {
  const { kept, shelf } = serve();
  const sent: number[] = [];
  const onProgress = (part: number) => sent.push(part);
  const added = await shelf.upload(SESSION, book, packed, { onProgress });
  expect(added.size).toBeGreaterThan(PIECE);
  expect(kept.get('/books/a')).toEqual({ title: 'Der Zug', pages: 2, size: added.size, addedAt: 1 });
  expect(sent).toHaveLength(2);
  expect(sent[1]).toBe(1);

  const back = await shelf.download(SESSION, added);
  const { file, ...contents } = packed;
  expect(back).toEqual(contents);
  const original = await shelf.original(SESSION, added);
  expect(original.length).toBe(PIECE);
  const [found, sentThere] = [await original.read(PIECE - 500, PIECE), file.slice(PIECE - 500)];
  expect(Buffer.from(found).equals(Buffer.from(sentThere))).toBe(true);
});

it('sends no pieces of a book that arrived before, or does not fit', async () => {
  const there = serve({ complete: true });
  await there.shelf.upload(SESSION, book, packed);
  expect([...there.kept.keys()]).toEqual(['/books/a']);

  const full = serve({ problem: 'full' });
  await expect(full.shelf.upload(SESSION, book, packed)).rejects.toMatchObject({ problem: 'full' });
});
