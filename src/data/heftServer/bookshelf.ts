import type { Bookshelf, Glossary } from '../types';
import type { Ask } from './ask';

/** The same as in `worker/src/bookshelf.ts`. */
export const PIECE = 1_000_000;

/** Reaches the owner's books on Heft's server (see `worker/`). */
export function createBookshelf(ask: Ask): Bookshelf {
  const path = (id: string, part?: string | number) => ['/books', id, part].filter((one) => one !== undefined).join('/');
  return {
    list: ({ token }, places, signal) => ask('/books', { token, post: { places }, signal }),
    async upload({ token }, { id, title, pages, size, addedAt }, { file, glossary }, { signal, onProgress } = {}) {
      await ask(path(id), { token, post: { id, title, pages, size, addedAt, glossary }, signal });
      for (let start = 0; start < size; start += PIECE) {
        const send = file.slice(start, start + PIECE);
        await ask(path(id, start / PIECE), { token, send, signal });
        onProgress?.(Math.min(1, (start + PIECE) / size));
      }
    },
    async download({ token }, { id, size }, { signal, onProgress } = {}) {
      const glossary = await ask<Glossary>(path(id, 'glossary'), { token, signal });
      const file = new Uint8Array(size);
      for (let start = 0; start < size; start += PIECE) {
        const piece = await ask<ArrayBuffer>(path(id, start / PIECE), { token, as: 'arrayBuffer', signal });
        file.set(new Uint8Array(piece), start);
        onProgress?.(Math.min(1, (start + PIECE) / size));
      }
      return { file: file.buffer, glossary };
    },
    delete: ({ token }, id) => ask(path(id, 'delete'), { token, post: {} }),
    forms: ({ token }, signal) => ask('/forms', { token, signal }),
  };
}
