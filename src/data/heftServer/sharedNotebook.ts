import type { SharedNotebook, Transcript } from '../types';
import type { Ask } from './ask';

/** Reaches the owner's words, sentences and episodes on Heft's server (see `worker/`). */
export function createSharedNotebook(ask: Ask): SharedNotebook {
  const path = (id: string) => `/episodes/${id}/transcript`;
  return {
    sync: ({ token }, changes, signal) => ask('/sync', { token, post: changes, signal }),
    upload: ({ token }, id, transcript, signal) =>
      ask(path(id), { token, post: { transcript }, signal }),
    transcript: async ({ token }, id, signal) =>
      (await ask<{ transcript: Transcript }>(path(id), { token, signal })).transcript,
  };
}
