import { expect } from '@playwright/test';

import { HOME, ORIGIN } from './address';
import { SERVER } from '../src/data/heftServer/ask';
import { fakeServer, logIn, test } from './server';

test('a saved word survives a reload, and after logging in the app contacts only its server', async ({ page }) => {
  await fakeServer(page);
  await page.goto(`${HOME}/`);
  await logIn(page);
  await expect(page.getByRole('tab', { name: 'Library' })).toBeVisible();

  const foreignRequests: string[] = [];
  const errors: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    const own = url.startsWith(`${ORIGIN}/`) || url === `${SERVER}/sync` || url === `${SERVER}/books` || url === `${SERVER}/words`;
    if (!own && !/^(data|blob):/.test(url)) foreignRequests.push(url);
  });
  page.on('websocket', (socket) => foreignRequests.push(socket.url()));
  page.on('pageerror', (error) => errors.push(error.message));

  await page.reload();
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
  await page.getByRole('tab', { name: 'Notebook' }).tap();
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

test('opening the address of a text asks to log in, then opens that text', async ({ page }) => {
  await fakeServer(page);
  await page.goto(`${HOME}/reader/das-rote-heft`);
  await logIn(page);
  await expect(page.getByText('Tap a word to see what it means.', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Back' }).tap();
  await expect(page.getByRole('button', { name: 'Add a book' })).toBeVisible();
});
