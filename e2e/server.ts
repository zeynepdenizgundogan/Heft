import { expect, test as base, type Page, type Route } from '@playwright/test';

import { SERVER } from '../src/data/heftServer/ask';
import { fakeServer as fakeNotebook } from '../src/data/sync/fakeServer';
import { answerBooks, type Books } from './bookshelf';

const EMAIL = 'owner@example.com';
const PASSWORD = 'grüner Zug im Mai';

// In Playwright's WebKit the fake server below is skipped once a service worker is active, and the
// test would talk to the real one. So opening offline is tested in Chrome only.
export const test = base.extend({
  serviceWorkers: async ({ browserName }, provide) => {
    await provide(browserName === 'chromium' ? 'allow' : 'block');
  },
});

/** Without the token, because an audio player can't send it. */
const AUDIO_LINK = '/audio/1/signed?from=x';

/** What Heft's server keeps. Two pages with the same storage are two devices of the owner. */
export const createStorage = () => ({
  notebook: fakeNotebook().notebook,
  files: new Map<string, Buffer>(),
  books: new Map() as Books,
});

/**
 * Plays the part of Heft's server. `podcast` answers the paths below /podcast, and `sound` is the
 * audio of every episode.
 */
export async function fakeServer(
  page: Page,
  podcast: (path: string) => { json?: unknown; body?: Buffer | string } = () => ({}),
  { notebook, files, books } = createStorage(),
  sound: Buffer = Buffer.alloc(0),
) {
  const origin = { 'access-control-allow-origin': '*' };
  // Safari does not let "*" stand for the Authorization header. The real server names it too.
  const headers = { ...origin, 'access-control-allow-headers': 'authorization,content-type' };
  await page.route(`${SERVER}/**`, async (route) => {
    const request = route.request();
    if (request.method() === 'OPTIONS') return route.fulfill({ headers });
    const path = request.url().slice(SERVER.length);
    if (path === '/login') {
      const { email, password } = request.postDataJSON();
      const right = email === EMAIL && password === PASSWORD;
      if (right) return route.fulfill({ headers, json: { token: 'session' } });
      return route.fulfill({ status: 401, headers, json: { problem: 'wrong' } });
    }
    if (path === AUDIO_LINK) return route.fulfill(partOf(sound, request.headers(), headers));
    expect(request.headers().authorization).toBe('Bearer session');
    if (path === '/logout') return route.fulfill({ headers, json: {} });
    if (path === '/sync') {
      const session = { email: EMAIL, token: 'session' };
      return route.fulfill({ headers, json: await notebook.sync(session, request.postDataJSON()) });
    }
    if (path === '/words') return route.fulfill({ headers, json: {} });
    const book = answerBooks(books, request, path);
    if (book) return route.fulfill({ headers, ...book });
    if (path === '/audio') return route.fulfill({ headers, json: { path: AUDIO_LINK } });
    if (path.startsWith('/episodes/')) {
      if (request.method() === 'GET') return route.fulfill({ headers, body: files.get(path) });
      files.set(path, request.postDataBuffer()!);
      return route.fulfill({ headers, json: {} });
    }
    return route.fulfill({ headers, ...podcast(path.replace('/podcast', '')) });
  });
}

/** Browsers ask for a part of the sound when the user jumps to another place. */
function partOf(sound: Buffer, asked: Record<string, string>, headers: Record<string, string>) {
  const type = { ...headers, 'content-type': 'audio/wav', 'accept-ranges': 'bytes' };
  const [, from, to] = /^bytes=(\d+)-(\d*)$/.exec(asked.range ?? '') ?? [];
  if (from === undefined) return { headers: type, body: sound };
  const body = sound.subarray(Number(from), to ? Number(to) + 1 : undefined);
  const range = `bytes ${from}-${Number(from) + body.length - 1}/${sound.length}`;
  return { status: 206, headers: { ...type, 'content-range': range }, body };
}

/** No internet, also for the server that is played above. Returns a function that brings it back. */
export async function goOffline(page: Page) {
  const refuse = (route: Route) => route.abort('internetdisconnected');
  await page.route(`${SERVER}/**`, refuse);
  await page.context().setOffline(true);
  return async () => {
    await page.context().setOffline(false);
    await page.unroute(`${SERVER}/**`, refuse);
  };
}

export async function logIn(page: Page, { stay = false, password = PASSWORD } = {}) {
  await page.getByLabel('Email').fill(EMAIL);
  await page.getByLabel('Password', { exact: true }).fill(password);
  if (stay) await page.getByRole('checkbox').tap();
  await page.getByRole('button', { name: 'Log in' }).tap();
}
