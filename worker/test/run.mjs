/** Runs the server on this computer, with an answer of our own for every request it sends out. */
import { readFile } from 'node:fs/promises';

import { build } from 'esbuild';
import { convertV4MiniflareOptions, Miniflare } from 'miniflare';

const { outputFiles } = await build({
  entryPoints: [new URL('../src/index.ts', import.meta.url).pathname],
  bundle: true,
  format: 'esm',
  external: ['cloudflare:workers'],
  write: false,
});

/** Cloudflare serves the files of the dictionary. */
async function dictionary(request) {
  const file = new URL(`../dictionary${new URL(request.url).pathname}`, import.meta.url);
  return new Response(await readFile(file));
}

export const ORIGIN = 'https://app.example';

/** `persist` is a folder that keeps the storage, `files` answers for the files next to the server. `script` runs instead of the real server. */
export function startServer({ secrets, outside, persist, files = dictionary, script = outputFiles[0].text }) {
  const server = new Miniflare(convertV4MiniflareOptions({
    modules: true,
    script,
    resourcePersistencePath: persist,
    compatibilityDate: '2026-12-01',
    durableObjects: {
      ACCOUNT: { className: 'Account', useSQLite: true },
      NOTEBOOK: { className: 'Notebook', useSQLite: true },
      EPISODE_FILES: { className: 'EpisodeFiles', useSQLite: true },
      BOOKSHELF: { className: 'Bookshelf', useSQLite: true },
    },
    bindings: { ORIGINS: ORIGIN, ...secrets },
    serviceBindings: { DICTIONARY: files },
    outboundService: outside,
  }));
  async function send(method, path, { token, body, ip = '1.1.1.1', headers: more } = {}) {
    const headers = { Origin: ORIGIN, 'CF-Connecting-IP': ip, ...more };
    if (token) headers.Authorization = `Bearer ${token}`;
    return server.dispatchFetch(`https://server.example${path}`, {
      method,
      headers,
      body: body instanceof Uint8Array ? body : body && JSON.stringify(body),
    });
  }
  return { send, stop: () => server.dispose() };
}
