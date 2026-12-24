import { expect } from '@playwright/test';

import { HOME } from './address';
import { downloadEpisode, hum, prepareEpisode } from './episode';
import { createStorage, fakeServer, logIn, test } from './server';

test('an episode and a word reach the other device, and are deleted everywhere', async ({
  page: tablet,
  browser,
  contextOptions,
}) => {
  const storage = createStorage();
  const other = await browser.newContext({ ...contextOptions, serviceWorkers: 'block' });
  const phone = await other.newPage();
  await prepareEpisode(phone, storage);
  await phone.getByRole('link', { name: 'Bahnhof' }).tap();
  await phone.getByRole('button', { name: 'Save', exact: true }).tap();
  await phone.getByRole('button', { name: 'Close' }).tap({ position: { x: 20, y: 20 } });
  await expect.poll(() => [...storage.files.keys()]).toEqual([
    expect.stringMatching(/^\/episodes\/[\w-]+\/transcript$/),
  ]);
  await phone.goto(`${HOME}/`);
  await phone.getByRole('button', { name: 'Account' }).tap();
  await expect(phone.getByText('Up to date.')).toBeVisible();

  await fakeServer(tablet, undefined, storage, hum());
  await tablet.goto(`${HOME}/`);
  await logIn(tablet, { stay: true });
  await expect(tablet.getByText('der Bahnhof')).toBeVisible();
  await downloadEpisode(tablet);
  await tablet.getByRole('button', { name: /^720: Anschluss finden/ }).tap();
  await expect(tablet.getByRole('link', { name: 'Bahnhof' })).toBeVisible();
  await expect(tablet.getByText('0:00 / 2:00')).toBeVisible();

  await tablet.getByRole('button', { name: 'Delete episode' }).tap();
  await tablet.getByRole('button', { name: 'Remove download' }).tap();
  await expect(tablet.getByRole('button', { name: 'Download 720: Anschluss finden' })).toBeVisible();
  await phone.goto(`${HOME}/library`);
  await phone.getByRole('button', { name: /^720: Anschluss finden/ }).tap();
  await phone.getByRole('button', { name: 'Delete episode' }).tap();
  const sent = phone.waitForResponse((response) => response.url().endsWith('/sync'));
  await phone.getByRole('button', { name: 'Delete everywhere' }).tap();
  await sent;
  await tablet.reload();
  await expect(tablet.getByText('No episodes yet')).toBeVisible();
  await tablet.getByRole('tab', { name: 'Notebook' }).tap();
  await expect(tablet.getByRole('button', { name: 'Delete der Bahnhof' })).toBeVisible();
  await other.close();
});
