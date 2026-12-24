import { expect, type Page } from '@playwright/test';

import { HOME } from './address';
import { makePdf } from './pdf';
import { createStorage, fakeServer, goOffline, logIn, test } from './server';

const PAGES = [
  ['Der Mann fährt zum Bahn-', 'hof. Dort wartet er.'],
  ['Die zweite Seite.', 'Der Zug kommt heute nicht.'],
  ['Das Ende.'],
];

async function openLibrary(page: Page, storage: ReturnType<typeof createStorage>) {
  await fakeServer(page, undefined, storage);
  await page.goto(`${HOME}/library`);
  await logIn(page, { stay: true });
}

async function choose(page: Page, name: string, buffer: Buffer) {
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Add a book' }).tap();
  await (await chooser).setFiles({ name, mimeType: 'application/pdf', buffer });
}

/** Taps a part of a line on the page, from 0 at its left end to 1. */
async function tapLine(page: Page, line: string, part: number) {
  const box = (await page.getByText(line, { exact: true }).boundingBox())!;
  await page.touchscreen.tap(box.x + box.width * part, box.y + box.height / 2);
}

const closeSheet = (page: Page) => page.getByRole('button', { name: 'Close' }).tap({ position: { x: 20, y: 20 } });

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
  // The next page is on the screen too, before anything is scrolled.
  await expect(page.getByText('Die zweite Seite.')).toBeVisible();
  // The rest of a word that is divided at the end of the line above.
  await tapLine(page, 'hof. Dort wartet er.', 0.05);
  await expect(page.getByLabel('Word', { exact: true })).toHaveValue('der Bahnhof');
  await expect(page.getByLabel('Meaning', { exact: true })).toHaveValue('train station');
  await expect(page.getByTestId('open-word')).toHaveCount(2);
  await closeSheet(page);
  // Also after the page became larger.
  await page.getByRole('button', { name: 'Larger text' }).tap();
  await tapLine(page, 'Der Mann fährt zum Bahn-', 0.48);
  await expect(page.getByLabel('Word', { exact: true })).toHaveValue('fahren');
  await closeSheet(page);
  await page.getByRole('button', { name: 'Smaller text' }).tap();

  await page.getByRole('region', { name: 'Der Bahnhof' }).evaluate((pages) => pages.scrollTo(0, pages.scrollHeight));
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
  await expect(other.getByText('Das Ende.')).toBeVisible();
  await other.getByRole('button', { name: 'Delete book' }).tap();
  await other.getByRole('button', { name: 'Delete everywhere' }).tap();
  await expect(other.getByText('No books yet')).toBeVisible();

  await page.reload();
  await expect(page.getByText('No books yet')).toBeVisible();
  expect(storage.books.size).toBe(0);
  expect(errors).toEqual([]);
});

test('a downloaded book opens without internet', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'see the service worker in server.ts');
  await openLibrary(page, createStorage());
  await choose(page, 'Zug.pdf', makePdf(PAGES));
  await page.getByRole('button', { name: 'Add book' }).tap();
  await expect(page.getByText('On this device')).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await goOffline(page);
  await page.reload();
  await page.getByRole('button', { name: /^Zug/ }).tap();
  await expect(page.getByText('Der Mann fährt zum Bahn-')).toBeVisible();
  await tapLine(page, 'Der Mann fährt zum Bahn-', 0.48);
  await expect(page.getByLabel('Meaning', { exact: true })).toHaveValue('to go');
});

test('opening a book does not change the page, also where that page can’t be at the top', async ({ page }) => {
  const storage = createStorage();
  await openLibrary(page, storage);
  const wide = Array.from({ length: 20 }, (_, index) => [`Das ist die Seite Nummer ${index + 1}.`]);
  await choose(page, 'Bilder.pdf', makePdf(wide, 300));
  await page.getByRole('button', { name: 'Add book' }).tap();
  await expect(page.getByText('On this device')).toBeVisible();
  const [kept] = storage.books.values();
  kept!.book = { ...kept!.book, page: 17, pageAt: Date.now() };
  await page.reload();
  await expect(page.getByText(/Page 18$/)).toBeVisible();
  await page.getByRole('button', { name: /^Bilder/ }).tap();
  await expect(page.getByText('Das ist die Seite Nummer 18.')).toBeVisible();
  await expect(page.getByLabel('Page 18 of 20')).toBeVisible();
  await page.getByRole('button', { name: 'Back' }).tap();
  await expect(page.getByText(/Page 18$/)).toBeVisible();
  expect(kept!.book.page).toBe(17);
});

test('what is not a book with text is refused', async ({ page }) => {
  await openLibrary(page, createStorage());
  await choose(page, 'Scan.pdf', makePdf([[], []]));
  await expect(page.getByText(/The pages of this book are pictures/)).toBeVisible();
  await closeSheet(page);
  await choose(page, 'Brief.pdf', Buffer.from('Hallo'));
  await expect(page.getByText(/Heft can’t open this file/)).toBeVisible();
});
