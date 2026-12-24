import { expect } from '@playwright/test';

import type { Changes } from '../src/data/types';
import { HOME } from './address';
import { downloadEpisode, hum, prepareEpisode } from './episode';
import { createStorage, fakeServer, goOffline, logIn, test } from './server';

test('an episode from another device plays from the internet, is read offline, and plays offline after a download', async ({
  page: tablet,
  browser,
  browserName,
  contextOptions,
}) => {
  test.skip(browserName !== 'chromium', 'Needs sound without a sound card, and a service worker.');
  const storage = createStorage();
  const other = await browser.newContext({ ...contextOptions, serviceWorkers: 'block' });
  const phone = await other.newPage();
  await prepareEpisode(phone, storage);
  // The transcript goes first, and only then the episode. Closing in between would lose the episode.
  await expect.poll(() => listed(storage)).toBe(1);
  await other.close();

  const ranges: (string | undefined)[] = [];
  tablet.on('request', (request) => {
    if (request.url().includes('/audio/')) ranges.push(request.headers().range);
  });
  await fakeServer(tablet, undefined, storage, hum());
  await tablet.goto(`${HOME}/`);
  await logIn(tablet, { stay: true });
  // Going to another page before the answer would stop the login.
  await expect(tablet.getByRole('tab', { name: 'Library' })).toBeVisible();
  const open = async () => {
    await tablet.goto(`${HOME}/library`);
    await tablet.getByRole('button', { name: /^720: Anschluss finden/ }).tap();
  };
  const pause = tablet.getByRole('button', { name: 'Pause' });
  // The second time it may be the current one, because that is where the user stopped.
  const later = tablet.getByRole('button', { name: /^(Play from|Current sentence): Das ist der 6\. Satz/ });
  const spoken = tablet.getByRole('button', { name: 'Current sentence: Das ist der 7. Satz' });

  await open();
  await later.tap();
  await expect(spoken).toBeVisible({ timeout: 8000 });
  await pause.tap();
  expect(ranges.length).toBeGreaterThan(0);
  await tablet.goto(`${HOME}/library`);
  await expect(tablet.getByText('On this device')).toBeHidden();

  await tablet.evaluate(() => navigator.serviceWorker.ready);
  const goOnline = await goOffline(tablet);
  await open();
  await expect(tablet.getByText('You need internet to listen')).toBeVisible();
  await tablet.getByRole('link', { name: 'Bahnhof' }).tap();
  await tablet.getByRole('button', { name: 'Save', exact: true }).tap();
  await expect(tablet.getByRole('button', { name: 'Saved', exact: true })).toBeVisible();
  await tablet.getByRole('button', { name: 'Close' }).tap({ position: { x: 20, y: 20 } });
  await tablet.getByRole('button', { name: 'Play', exact: true }).tap();
  await expect(pause).toBeHidden();

  await goOnline();
  await downloadEpisode(tablet);
  await goOffline(tablet);
  await open();
  await later.tap();
  await expect(spoken).toBeVisible({ timeout: 8000 });
  await expect(tablet.getByText('You need internet to listen')).toBeHidden();
});

/** How many episodes and words another device would get. */
async function listed({ notebook }: ReturnType<typeof createStorage>): Promise<number> {
  const session = { email: '', token: '' };
  const nothing: Changes = { since: 0, kinds: ['word', 'episode'], added: [], removed: [], positions: [] };
  return (await notebook.sync(session, nothing)).added.length;
}
