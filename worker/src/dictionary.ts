/** Looks up words in the files that `tools/dictionary/build.py` makes. */
import type { Env } from './env';
import { refuse } from './refuse';

/** The same number as in `build.py`. */
const FILES = 1024;
/** A question is about the words of one sentence. */
const MOST = 40;

export async function handleWords(request: Request, env: Env): Promise<Response> {
  const body = await request.json<{ words?: unknown }>().catch(() => null);
  if (!isWords(body?.words)) return refuse(400, 'unknown');
  const byFile = Map.groupBy(new Set(body.words), fileOf);
  const found = await Promise.all(
    [...byFile].map(async ([file, words]) => {
      const answer = await env.DICTIONARY.fetch(`https://dictionary/${file}.json`);
      const entries = await answer.json<Record<string, unknown>>();
      return words.filter((word) => Object.hasOwn(entries, word)).map((word) => [word, entries[word]]);
    }),
  );
  return Response.json(Object.fromEntries(found.flat()));
}

/** FNV-1a, as in `build.py`. */
function fileOf(word: string): number {
  let code = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(word)) code = Math.imul(code ^ byte, 0x01000193);
  return (code >>> 0) % FILES;
}

const isWords = (value: unknown): value is string[] =>
  Array.isArray(value) && value.length <= MOST && value.every((word) => typeof word === 'string');
