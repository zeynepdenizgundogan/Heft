import { piecesOf, unpack } from '../books/pack';
import type { Bookshelf } from '../types';
import type { Ask } from './ask';

/** The same as in `worker/src/bookshelf.ts`. */
export const PIECE = 1_000_000;

/** Reaches the owner's books on Heft's server (see `worker/`). */
export function createBookshelf(ask: Ask): Bookshelf {
  return {
    list: ({ token }, places, signal) => ask('/books', { token, post: { places }, signal }),
    async upload({ token }, book, contents, { signal, onProgress } = {}) {
      const { size, piece } = piecesOf(contents, PIECE);
      const { id, title, pages, addedAt } = book;
      const post = { title, pages, size, addedAt };
      const { complete } = await ask<{ complete: boolean }>(`/books/${id}`, { token, post, signal });
      const count = complete ? 0 : Math.ceil(size / PIECE);
      for (let number = 0; number < count; number++) {
        await ask(`/books/${id}/${number}`, { token, send: piece(number), signal });
        onProgress?.((number + 1) / count);
      }
      return { ...book, size };
    },
    download({ token }, { id, size }, { signal, onProgress } = {}) {
      const count = Math.ceil(size / PIECE);
      return unpack(size, PIECE, async (number) => {
        const piece = await ask<ArrayBuffer>(`/books/${id}/${number}`, { token, as: 'arrayBuffer', signal });
        onProgress?.((number + 1) / count);
        return piece;
      });
    },
    delete: ({ token }, id) => ask(`/books/${id}/delete`, { token, post: {} }),
    forms: ({ token }, signal) => ask('/forms', { token, signal }),
  };
}
