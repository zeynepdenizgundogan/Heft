import { readFileSync } from 'node:fs';

import { expect, test } from '@playwright/test';

const ORIGIN = 'http://localhost:4173';
const base = /src="([^"]*)\/_expo\//.exec(readFileSync('dist/index.html', 'utf8'))?.[1] ?? '';

test('a saved word survives a reload, and the app contacts nobody', async ({ page }) => {
  const foreignRequests: string[] = [];
  const errors: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    if (!url.startsWith(`${ORIGIN}/`) && !/^(data|blob):/.test(url)) foreignRequests.push(url);
  });
  page.on('websocket', (socket) => foreignRequests.push(socket.url()));
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto(`${ORIGIN}${base}/`);
  await page.getByRole('tab', { name: 'Library' }).tap();
  await page.getByRole('button', { name: /Das rote Heft.* words/ }).tap();

  await page.getByRole('link', { name: 'Bahnhof', exact: true }).tap();
  await expect(page.getByLabel('Word', { exact: true })).toHaveValue('der Bahnhof');
  await expect(page.getByLabel('Meaning', { exact: true })).toHaveValue('train station');
  await page.getByRole('button', { name: 'Save', exact: true }).tap();
  await expect(page.getByRole('button', { name: 'Saved', exact: true })).toBeVisible();

  // The free area above the sheet closes it.
  await page.getByRole('button', { name: 'Close' }).tap({ position: { x: 20, y: 20 } });
  await page.getByRole('button', { name: 'Back' }).tap();
  await page.getByRole('tab', { name: 'Words' }).tap();
  const deleteButton = page.getByRole('button', { name: 'Delete der Bahnhof' });
  await expect(deleteButton).toBeVisible();

  await page.reload();
  await expect(deleteButton).toBeVisible();

  await deleteButton.tap();
  await expect(deleteButton).toBeHidden();
  await page.getByRole('button', { name: 'Undo' }).tap();
  await expect(deleteButton).toBeVisible();

  expect(foreignRequests).toEqual([]);
  expect(errors).toEqual([]);
});

test('reloading inside a text opens the same text', async ({ page }) => {
  await page.goto(`${ORIGIN}${base}/reader/das-rote-heft`);
  await expect(page.getByText('Tap a word to see what it means.')).toBeVisible();
  await page.getByRole('button', { name: 'Back' }).tap();
  await expect(page.getByRole('button', { name: 'Add file' })).toBeVisible();
});
