import { expect, test as base, type Page } from '@playwright/test';

import { SERVER } from '../src/data/heftServer/ask';
import { fakeServer as fakeNotebook } from '../src/data/sync/fakeServer';

const EMAIL = 'owner@example.com';
const PASSWORD = 'grüner Zug im Mai';

// In Playwright's WebKit the fake server below is skipped once a service worker is active, and the
// test would talk to the real one. So opening offline is tested in Chrome only.
export const test = base.extend({
  serviceWorkers: async ({ browserName }, provide) => {
    await provide(browserName === 'chromium' ? 'allow' : 'block');
  },
});

/** What Heft's server keeps. Two pages with the same storage are two devices of the owner. */
export const createStorage = () => ({
  notebook: fakeNotebook().notebook,
  files: new Map<string, Buffer>(),
});

/** Plays the part of Heft's server. `podcast` answers the paths below /podcast. */
export async function fakeServer(
  page: Page,
  podcast: (path: string) => { json?: unknown; body?: Buffer | string } = () => ({}),
  { notebook, files } = createStorage(),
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
    expect(request.headers().authorization).toBe('Bearer session');
    if (path === '/logout') return route.fulfill({ headers, json: {} });
    if (path === '/sync') {
      const session = { email: EMAIL, token: 'session' };
      return route.fulfill({ headers, json: await notebook.sync(session, request.postDataJSON()) });
    }
    if (path.startsWith('/episodes/')) {
      if (request.method() === 'GET') return route.fulfill({ headers, body: files.get(path) });
      files.set(path, request.postDataBuffer()!);
      return route.fulfill({ headers, json: {} });
    }
    return route.fulfill({ headers, ...podcast(path.replace('/podcast', '')) });
  });
}

export async function logIn(page: Page, { stay = false, password = PASSWORD } = {}) {
  await page.getByLabel('Email').fill(EMAIL);
  await page.getByLabel('Password', { exact: true }).fill(password);
  if (stay) await page.getByRole('checkbox').tap();
  await page.getByRole('button', { name: 'Log in' }).tap();
}
