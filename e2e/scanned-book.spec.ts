import { expect, type Page } from '@playwright/test';

import { addAndOpen, choose, openLibrary } from './library';
import { makePdf } from './pdf';
import { isOnLetters, word } from './printed';
import { createStorage, test } from './server';

const PIXELS: [number, number] = [1240, 1757];
const DRAWING = `<svg width="700" height="420"><rect width="700" height="420" fill="#7a9"/><circle cx="240" cy="210" r="140" fill="#c53"/></svg>`;

/** A photo of a page, as a scanner makes it: a little askew and gray. */
async function photo(page: Page, body: string): Promise<Buffer> {
  const paper = await page.context().newPage();
  await paper.setViewportSize({ width: PIXELS[0] / 2, height: Math.ceil(PIXELS[1] / 2) });
  await paper.setContent(`
    <body style="margin: 0; background: #eee6d8; color: #333">
      <div style="padding: 60px; font: 17px/1.6 serif; transform: rotate(0.5deg); zoom: 1">${body}</div>
    </body>`);
  const jpeg = await paper.screenshot({ type: 'jpeg', quality: 80, clip: { x: 0, y: 0, width: 620, height: 878 } });
  await paper.close();
  return jpeg;
}

const asPage = (jpeg: Buffer, pixels: [number, number]) => ({
  lines: [],
  picture: { jpeg, pixels, place: [0, 0, 420, 595] as [number, number, number, number] },
});

test('the words and the picture of a scanned book are read once', async ({ page }) => {
  test.setTimeout(90_000);
  const storage = createStorage();
  await openLibrary(page, storage);
  const ratio = await page.evaluate(() => devicePixelRatio);
  const pixels: [number, number] = [620 * ratio, 878 * ratio];
  const pages = [
    await photo(page, '<h1>Rotkäppchen</h1><p>Es war einmal ein kleines süßes Mädchen, das hatte jedermann lieb, der sie nur ansah.</p><p>Der Mann fährt zum Bahnhof.</p>'),
    await photo(page, `<p>Die Großmutter wohnte draußen im Wald.</p>${DRAWING}<p>Dann kam der Wolf.</p>`),
  ];
  await addAndOpen(page, makePdf(pages.map((jpeg) => asPage(jpeg, pixels))));
  await expect(page.getByRole('heading', { name: 'Rotkäppchen' })).toBeVisible();
  await expect(
    page.getByText('Es war einmal ein kleines süßes Mädchen, das hatte jedermann lieb, der sie nur ansah.'),
  ).toBeVisible();
  await page.getByRole('link', { name: 'fährt', exact: true }).tap();
  await expect(page.getByLabel('Meaning', { exact: true })).toHaveValue('to go');
  await page.getByRole('button', { name: 'Close' }).tap({ position: { x: 20, y: 20 } });

  await page.getByRole('button', { name: 'Read by scrolling' }).tap();
  const parts = page.getByRole('region', { name: 'Der Zug' });
  await expect(parts.getByRole('img')).toHaveCount(1);
  const drawing = await parts.getByRole('img').evaluate((image: HTMLImageElement) => [image.naturalWidth / image.naturalHeight, image.complete]);
  expect(drawing[1]).toBe(true);
  expect(Number(drawing[0])).toBeCloseTo(700 / 420, 0);
  const order = await parts.evaluate((area) => [...area.querySelectorAll('[data-place]')].map((part) => part.querySelector('img') ? 'picture' : part.textContent));
  expect(order.slice(-3)).toEqual(['Die Großmutter wohnte draußen im Wald.', 'picture', 'Dann kam der Wolf.']);
});

test('a scanned page with columns stays as it was printed, and its words can be tapped', async ({ page }) => {
  test.setTimeout(90_000);
  await openLibrary(page, createStorage());
  const ratio = await page.evaluate(() => devicePixelRatio);
  const column = (...lines: string[]) => `<div style="width: 240px">${lines.map((line) => `<p>${line}</p>`).join('')}</div>`;
  const left = column('Anna wohnt in Bonn.', 'Sie arbeitet sehr viel.', 'Sie mag Musik und Tee.', 'Morgens trinkt sie Kaffee.');
  const right = column('Paul wohnt in Wien.', 'Er kocht gern für alle.', 'Er mag Fußball und Bücher.', 'Der Mann fährt nach Hause.');
  const jpeg = await photo(page, `<h1>Zwei Freunde</h1><div style="display: flex; gap: 20px">${left}${right}</div>`);
  await addAndOpen(page, makePdf([asPage(jpeg, [620 * ratio, 878 * ratio])]));
  await expect(page.getByRole('img', { name: 'Page 1, as it was printed' })).toBeVisible();
  for (const name of ['Freunde', 'Bonn', 'Morgens', 'Paul', 'fährt']) {
    expect(await isOnLetters(page, name), name).toBeGreaterThan(0.6);
  }
  await word(page, 'fährt').tap();
  await expect(page.getByLabel('Meaning', { exact: true })).toHaveValue('to go');
});

test('the pictures of a book with text are between its paragraphs, and are not read', async ({ page }) => {
  await openLibrary(page, createStorage());
  const read: string[] = [];
  page.on('request', (request) => request.url().includes('/tesseract/') && read.push(request.url()));
  const jpeg = await photo(page, `${DRAWING}Hallo`);
  const ratio = await page.evaluate(() => devicePixelRatio);
  const picture = { jpeg, pixels: [620 * ratio, 878 * ratio] as [number, number], place: [40, 100, 200, 283] as [number, number, number, number] };
  await addAndOpen(page, makePdf([{ lines: ['Der Mann fährt zum Bahnhof und wartet dort.'], picture }, { lines: ['Dann kommt der Zug. Er ist rot und sehr alt.'] }]));
  const parts = page.getByRole('region', { name: 'Der Zug' });
  await expect(parts.getByRole('img')).toHaveCount(1);
  const [, shown] = await parts.evaluate((area) => [...area.querySelectorAll('[data-place]')].map((part) => part.querySelector('img')?.naturalWidth ?? 0));
  // Half of the page is as wide as half of the picture of a page.
  expect(shown).toBeGreaterThan(500);
  expect(read).toEqual([]);
});

test('a drawing behind the text of a page is shown too', async ({ page }) => {
  await openLibrary(page, createStorage());
  const jpeg = await photo(page, `<div style="height: 200px"></div>${DRAWING}`);
  const ratio = await page.evaluate(() => devicePixelRatio);
  const lines = ['Der Mann fährt zum Bahnhof und wartet dort.', 'Dann kommt der Zug. Er ist rot und sehr alt.'];
  await addAndOpen(page, makePdf([{ ...asPage(jpeg, [620 * ratio, 878 * ratio]), lines }]));
  await expect(page.getByRole('region', { name: 'Der Zug' }).getByRole('img')).toHaveCount(1);
});

test('a book of empty pages is refused', async ({ page }) => {
  test.setTimeout(60_000);
  await openLibrary(page, createStorage());
  await choose(page, 'Leer.pdf', makePdf([{ lines: [] }]));
  await expect(page.getByText('Heft found no words in this book.')).toBeVisible({ timeout: 30_000 });
});
