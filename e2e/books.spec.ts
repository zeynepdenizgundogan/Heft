import { expect } from '@playwright/test';

import { choose, closeSheet, openLibrary } from './library';
import { makePdf } from './pdf';
import { createStorage, goOffline, test } from './server';

const PAGES = [
  { lines: ['#Der Bahnhof', 'Der Mann fährt zum Bahn-', 'hof. Dort wartet er, und dann'] },
  { lines: ['liest er ein Buch. Der Zug kommt heute nicht.'] },
  { lines: ['#Das Ende', 'Er geht nach Hause.'] },
];

test('a book is added, read and gone from every device when it is deleted', async ({ page, browser, contextOptions }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const storage = createStorage();
  await openLibrary(page, storage);
  await choose(page, 'Der_Bahnhof.pdf', makePdf(PAGES));
  await expect(page.getByLabel('Title')).toHaveValue('Der Bahnhof');
  await page.getByRole('button', { name: 'Add book' }).tap();
  await expect(page.getByText('On this device')).toBeVisible();

  await page.getByRole('button', { name: /^Der Bahnhof/ }).tap();
  await expect(page.getByLabel('Page 1 of 3')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Der Bahnhof' })).toBeVisible();
  // One paragraph, although it was divided by a line and by a page.
  await expect(
    page.getByText('Der Mann fährt zum Bahnhof. Dort wartet er, und dann liest er ein Buch. Der Zug kommt heute nicht.'),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Bahnhof', exact: true }).last().tap();
  await expect(page.getByLabel('Word', { exact: true })).toHaveValue('der Bahnhof');
  await expect(page.getByLabel('Meaning', { exact: true })).toHaveValue('train station');
  await closeSheet(page);
  await page.getByRole('button', { name: 'Next page' }).tap();
  await expect(page.getByRole('heading', { name: 'Das Ende' })).toBeVisible();
  await expect(page.getByLabel('Page 3 of 3')).toBeVisible();
  await page.getByRole('button', { name: 'Back' }).tap();
  await expect(page.getByText(/Page 3$/)).toBeVisible();

  const other = await (await browser.newContext(contextOptions)).newPage();
  await openLibrary(other, storage);
  await expect(other.getByText(/3 pages · 0\.\d MB · Page 3/)).toBeVisible();
  await other.getByRole('button', { name: 'Download Der Bahnhof' }).tap();
  await expect(other.getByText('On this device')).toBeVisible();
  await other.getByRole('button', { name: /^Der Bahnhof/ }).tap();
  await expect(other.getByLabel('Page 3 of 3')).toBeVisible();
  await expect(other.getByText('Er geht nach Hause.')).toBeVisible();
  await other.getByRole('button', { name: 'Delete book' }).tap();
  await other.getByRole('button', { name: 'Delete everywhere' }).tap();
  await expect(other.getByText('No books yet')).toBeVisible();

  await page.reload();
  await expect(page.getByText('No books yet')).toBeVisible();
  expect(storage.books.size).toBe(0);
  expect(errors).toEqual([]);
});

test('a downloaded book opens without internet, but not its original pages', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'see the service worker in server.ts');
  await openLibrary(page, createStorage());
  await choose(page, 'Zug.pdf', makePdf(PAGES));
  await page.getByRole('button', { name: 'Add book' }).tap();
  await expect(page.getByText('On this device')).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await goOffline(page);
  await page.reload();
  await page.getByRole('button', { name: /^Zug/ }).tap();
  await page.getByRole('link', { name: 'fährt', exact: true }).tap();
  await expect(page.getByLabel('Meaning', { exact: true })).toHaveValue('to go');
  await closeSheet(page);
  await page.getByRole('button', { name: 'Original page' }).tap();
  await expect(page.getByText(/You need internet for this/)).toBeVisible();
});

test('a book from before the reader is read when it is downloaded', async ({ page }) => {
  const storage = createStorage();
  const words = Buffer.from(JSON.stringify({ fährt: { word: 'fahren', meaning: 'to go' } }));
  const head = Buffer.alloc(4);
  head.writeUInt32BE(words.length);
  const whole = Buffer.concat([head, words, makePdf(PAGES)]);
  const book = { id: 'old', title: 'Alt', pages: 3, size: whole.length, addedAt: 1, page: 0, pageAt: 0 };
  storage.books.set('old', { book, pieces: [whole] });
  await openLibrary(page, storage);
  await page.getByRole('button', { name: 'Download Alt' }).tap();
  await expect(page.getByText('On this device')).toBeVisible();
  await page.getByRole('button', { name: /^Alt/ }).tap();
  await page.getByRole('link', { name: 'fährt', exact: true }).tap();
  await expect(page.getByLabel('Meaning', { exact: true })).toHaveValue('to go');
  await closeSheet(page);
  await page.getByRole('button', { name: 'Original page' }).tap();
  await expect(page.locator('canvas')).toBeVisible();
});

test('what Heft can’t open is refused', async ({ page }) => {
  await openLibrary(page, createStorage());
  await choose(page, 'Brief.pdf', Buffer.from('Hallo'));
  await expect(page.getByText(/Heft can’t open this file/)).toBeVisible();
});
