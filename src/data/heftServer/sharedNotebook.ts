import { ServerError, type EpisodeFiles, type SharedNotebook } from '../types';
import type { Ask } from './ask';

/** Heft's server keeps files of at most 2 MB, so audio travels in parts. */
export const PART = 1024 * 1024;

/** Reaches the owner's words and episodes on Heft's server (see `worker/`). */
export function createSharedNotebook(ask: Ask): SharedNotebook {
  return {
    sync: ({ token }, changes, signal) => ask('/sync', { token, post: changes, signal }),
    async upload({ token }, id, { transcript, audio }, signal) {
      const path = `/episodes/${id}`;
      const size = audio.byteLength;
      await ask(`${path}/transcript`, { token, post: { transcript, size }, signal });
      for (let start = 0; start < size; start += PART) {
        const postFile = audio.slice(start, start + PART);
        await ask(`${path}/${start / PART}`, { token, postFile, signal });
      }
    },
    async download({ token }, id, { signal, onProgress } = {}): Promise<EpisodeFiles> {
      const path = `/episodes/${id}`;
      const { transcript, size } = await ask<{ transcript: EpisodeFiles['transcript']; size: number }>(
        `${path}/transcript`,
        { token, signal },
      );
      const audio = new Uint8Array(size);
      for (let start = 0; start < size; start += PART) {
        const part = await ask<ArrayBuffer>(`${path}/${start / PART}`, {
          token,
          as: 'arrayBuffer',
          signal,
        });
        if (part.byteLength !== Math.min(PART, size - start)) throw new ServerError('offline');
        audio.set(new Uint8Array(part), start);
        onProgress?.((start + part.byteLength) / size);
      }
      return { transcript, audio: audio.buffer };
    },
  };
}
