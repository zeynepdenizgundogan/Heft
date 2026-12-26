import { expect, type Page } from '@playwright/test';

import { HOME } from './address';
import { addAndOpen, closeSheet, openLibrary } from './library';
import { GREEN, mark } from './marking';
import { makePdf } from './pdf';
import { isOnLetters, tapOnTheRight, word } from './printed';
import { createStorage, fakeServer, logIn, test } from './server';

const STORY = ['Der Mann wartet lange, aber dann kommt der Zug.', 'Er ist rot und sehr alt, und keiner steigt aus.'];
const LEFT = ['Anna wohnt in Bonn.', 'Sie arbeitet viel.', 'Sie mag Musik.', 'Morgens trinkt sie Tee.'];
const RIGHT = ['Paul wohnt in Wien.', 'Er kocht gern.', 'Er mag Fußball.', 'Paul fährt zum Bahnhof.'];
/** A story, two columns, an exercise with gaps, and a story again. */
const PAGES = [
  { lines: STORY },
  { lines: [LEFT, RIGHT].flatMap((column, at) => column.map((text, row) => ({ text, x: 40 + at * 190, y: 80 + row * 20 }))) },
  { lines: ['1. Ich ________ nach Hause.', '2. Du ________ ein Buch.', '3. Wir ________ das Ende.'] },
  { lines: STORY.map((line) => line.replace('Mann', 'Hund')) },
];

const book = (page: Page) => page.getByRole('region', { name: 'Der Zug' });
test('exercises and columns stay as they were printed, and their words can be tapped', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openLibrary(page, createStorage());
  await addAndOpen(page, makePdf(PAGES));
  // The stories are text.
  await expect(book(page).getByText(STORY.join(' '), { exact: true })).toBeVisible();
  await expect(book(page).locator('img')).toHaveCount(2);

  for (const name of ['Anna', 'wohnt', 'Paul', 'fährt', 'Bahnhof']) {
    expect(await isOnLetters(page, name), name).toBeGreaterThan(0.6);
  }
  await word(page, 'fährt').tap();
  await expect(page.getByLabel('Meaning', { exact: true })).toHaveValue('to go');
  await closeSheet(page);

  // An exercise is small on a phone.
  const before = await word(page, 'fährt').evaluate((element) => element.getBoundingClientRect().height);
  await page.getByRole('button', { name: 'Enlarge page 2' }).tap();
  const after = await word(page, 'fährt').evaluate((element) => element.getBoundingClientRect().height);
  expect(after / before).toBeCloseTo(2, 0);
  expect(await isOnLetters(page, 'fährt')).toBeGreaterThan(0.6);
  await tapOnTheRight(page, 'fährt');
  await expect(page.getByLabel('Meaning', { exact: true })).toHaveValue('to go');
  await closeSheet(page);
  await page.getByRole('button', { name: 'Show all of page 2' }).tap();
  // Nothing hangs out of the page.
  await page.getByRole('button', { name: 'Read by scrolling' }).tap();
  await expect(word(page, 'fährt')).toBeVisible();
  const wide = await book(page).evaluate((area) => area.scrollWidth - area.clientWidth);
  expect(wide).toBe(0);
});

test('lines that are drawn to write on count as gaps, but the ones below a title do not', async ({ page }) => {
  await openLibrary(page, createStorage());
  const starts = ['1. Ich komme aus', '2. Ich wohne in', '3. Ich lerne'];
  const exercise = {
    lines: starts.map((text, row) => ({ text, x: 40, y: 100 + row * 30 })),
    rules: starts.map((_, row): [number, number, number] => [145, 101 + row * 30, 120]),
  };
  const titles = { lines: STORY.concat(STORY), rules: [40, 85, 105].map((y): [number, number, number] => [40, y, 340]) };
  await addAndOpen(page, makePdf([titles, exercise]));
  await page.getByRole('button', { name: 'Read by scrolling' }).tap();
  await expect(page.getByRole('img', { name: 'Page 2, as it was printed' })).toBeVisible();
  await expect(book(page).locator('img')).toHaveCount(1);
});

test('a word that is divided is whole, and a tap does not draw a printed page again', async ({ page }) => {
  await openLibrary(page, createStorage());
  const left = ['Er kommt zum Bahn-', 'hof und wartet.', 'Dann geht er.'].map((text, row) => ({ text, x: 40, y: 80 + row * 20 }));
  const right = ['Sie kommt nicht.', 'Sie wartet auch.', 'Dann fährt sie.'].map((text, row) => ({ text, x: 230, y: 80 + row * 20 }));
  await addAndOpen(page, makePdf([{ lines: STORY }, { lines: [...left, ...right] }]));
  await page.evaluate(() => {
    const measure = CanvasRenderingContext2D.prototype.measureText;
    CanvasRenderingContext2D.prototype.measureText = function (text) {
      document.title += '|';
      return measure.call(this, text);
    };
  });
  const before = await page.title();
  await word(page, 'Mann').tap();
  await expect(page.getByLabel('Meaning', { exact: true })).toBeVisible();
  await closeSheet(page);
  expect(await page.title()).toBe(before);
  await word(page, 'hof').tap();
  await expect(page.getByLabel('Word', { exact: true })).toHaveValue(/Bahnhof/);
});

test('a page fills the room when it is enlarged on a phone that lies on its side', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await openLibrary(page, createStorage());
  await addAndOpen(page, makePdf(PAGES.slice(1, 2)));
  await page.getByRole('button', { name: 'Enlarge page 1' }).tap();
  const picture = page.getByRole('img', { name: 'Page 1, as it was printed' });
  await expect.poll(async () => (await picture.boundingBox())!.width).toBeGreaterThan(600);
  await word(page, 'Anna').tap();
  await expect(page.getByLabel('Meaning', { exact: true })).toBeVisible();
});

test('a sentence on a printed page is kept with its color', async ({ page, browser, contextOptions }) => {
  const storage = createStorage();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openLibrary(page, storage);
  await addAndOpen(page, makePdf(PAGES));
  await mark(page, word(page, 'Paul'), word(page, 'gern'));
  await page.getByRole('button', { name: 'Add to notebook' }).tap();
  await expect(page.getByText('Paul wohnt in Wien. Er kocht gern', { exact: true })).toBeVisible();
  await page.getByRole('radio', { name: 'Green' }).tap();
  const sent = page.waitForResponse((answer) => answer.request().postData()?.includes('Paul wohnt') === true);
  await page.getByRole('button', { name: 'Add to notebook' }).tap();
  for (const name of ['Paul', 'Wien', 'gern']) await expect(word(page, name)).toHaveCSS('background-color', GREEN);
  await expect(word(page, 'Anna')).not.toHaveCSS('background-color', GREEN);

  await sent;
  const other = await browser.newContext({ ...contextOptions, serviceWorkers: 'block' });
  const tablet = await other.newPage();
  await fakeServer(tablet, undefined, storage);
  await tablet.goto(`${HOME}/library`);
  await logIn(tablet, { stay: true });
  await tablet.getByRole('button', { name: 'Download Der Zug' }).tap();
  await expect(tablet.getByText('On this device')).toBeVisible();
  await tablet.getByRole('button', { name: /^Der Zug/ }).tap();
  await tablet.getByRole('button', { name: 'Read by scrolling' }).tap();
  await expect(word(tablet, 'Paul')).toHaveCSS('background-color', GREEN);
});

test('a finger moves an enlarged page, and does not turn it', async ({ page, browserName }) => {
  // Only Safari on a real device can make such touches by itself.
  test.skip(browserName === 'webkit');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openLibrary(page, createStorage());
  await addAndOpen(page, makePdf(PAGES));
  const swipe = () =>
    word(page, 'Anna').evaluate((target) => {
      const send = (type: string, clientX: number) => {
        const touch = new Touch({ identifier: 1, target, clientX, clientY: 300 });
        target.dispatchEvent(new TouchEvent(type, { bubbles: true, touches: type === 'touchend' ? [] : [touch], changedTouches: [touch] }));
      };
      send('touchstart', 300);
      send('touchend', 100);
    });
  await page.getByRole('button', { name: 'Enlarge page 2' }).tap();
  await swipe();
  await expect(page.getByLabel('Page 1 of 4')).toBeVisible();
  await page.getByRole('button', { name: 'Show all of page 2' }).tap();
  await swipe();
  // The two last pages are on one screen.
  await expect(page.getByLabel('Page 4 of 4')).toBeVisible();
});
