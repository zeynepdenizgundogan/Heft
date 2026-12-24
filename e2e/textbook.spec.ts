import { expect, type Page } from '@playwright/test';

import { HOME } from './address';
import { addAndOpen, closeSheet, openLibrary } from './library';
import { GREEN, mark } from './marking';
import { makePdf } from './pdf';
import { isOnLetters, word } from './printed';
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
  await page.getByRole('button', { name: 'Read by scrolling' }).tap();
  // The stories are text.
  await expect(book(page).getByText(STORY.join(' '), { exact: true })).toBeVisible();
  await expect(book(page).locator('img')).toHaveCount(2);

  await word(page, 'fährt').scrollIntoViewIfNeeded();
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
  await word(page, 'fährt').tap();
  await expect(page.getByLabel('Meaning', { exact: true })).toHaveValue('to go');
  await closeSheet(page);
  await page.getByRole('button', { name: 'Show all of page 2' }).tap();
  // Nothing hangs out of the page.
  const wide = await book(page).evaluate((area) => area.scrollWidth - area.clientWidth);
  expect(wide).toBe(0);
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
