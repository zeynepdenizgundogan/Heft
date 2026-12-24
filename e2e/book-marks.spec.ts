import { expect, type Locator, type Page } from '@playwright/test';

import { HOME } from './address';
import { addAndOpen, closeSheet, openLibrary, wordsOnScreen } from './library';
import { makePdf } from './pdf';
import { createStorage, fakeServer, logIn, test } from './server';

const GREEN = 'rgb(189, 235, 196)';
const letters = (number: number) => String(number).replace(/\d/g, (digit) => 'abcdefghij'[Number(digit)]!);
/** Every word is there once. */
const PAGES = Array.from({ length: 6 }, (_, page) => ({
  lines: Array.from({ length: 13 }, (_line, line) =>
    Array.from({ length: 8 }, (_word, word) => `w${letters(1000 + page * 104 + line * 8 + word)}`).join(' '),
  ),
}));

const word = (page: Page, name: string) => page.getByRole('link', { name, exact: true });
/** Playwright's own `boundingBox` is wrong for text in columns that were scrolled. */
const middle = (locator: Locator) =>
  locator.evaluate((element) => {
    const { x, y, width, height } = element.getBoundingClientRect();
    return [x + width / 2, y + height / 2] as const;
  });
async function mark(page: Page, from: string, to: string) {
  await page.mouse.move(...(await middle(word(page, from))));
  await page.mouse.down();
  await page.mouse.move(...(await middle(word(page, to))), { steps: 8 });
  await page.mouse.up();
}
const add = (page: Page) => page.getByRole('button', { name: 'Add to notebook' });

test('a marked part of a book is kept, and has its color in both views and on the other device', async ({
  page,
  browser,
  contextOptions,
}) => {
  const storage = createStorage();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openLibrary(page, storage);
  await addAndOpen(page, makePdf(PAGES));
  await page.evaluate(() => document.fonts.ready);
  await page.getByRole('button', { name: 'Next page' }).tap();

  const before = await wordsOnScreen(page);
  const [first, second, last, after] = [before[2]!, before[3]!, before[12]!, before[13]!];
  await mark(page, first, last);
  await expect(add(page)).toBeVisible();
  // The button does not move the text, and the arrow keys belong to what is marked.
  expect(await wordsOnScreen(page)).toEqual(before);
  await page.keyboard.press('ArrowRight');
  expect(await wordsOnScreen(page)).toEqual(before);
  await expect(page.getByLabel('Meaning', { exact: true })).toBeHidden();
  await add(page).tap();
  await expect(page.getByText(before.slice(2, 13).join(' '), { exact: true })).toBeVisible();
  await page.getByRole('radio', { name: 'Green' }).tap();
  await add(page).tap();
  const isGreen = async (on = page) => {
    for (const name of [first, second, last]) await expect(word(on, name)).toHaveCSS('background-color', GREEN);
    await expect(word(on, after)).not.toHaveCSS('background-color', GREEN);
  };
  await isGreen();
  expect(await wordsOnScreen(page)).toEqual(before);

  await page.getByRole('button', { name: 'Read by scrolling' }).tap();
  await isGreen();
  const shown = await wordsOnScreen(page);
  await mark(page, shown[20]!, shown[30]!);
  await expect(add(page)).toBeVisible();
  expect(await wordsOnScreen(page)).toEqual(shown);

  // A short tap still opens the word, and a word may have a color too.
  await page.reload();
  await word(page, after).tap();
  await expect(page.getByLabel('Meaning', { exact: true })).toBeVisible();
  await page.getByLabel('Meaning', { exact: true }).fill('something');
  await page.getByRole('radio', { name: 'Green' }).tap();
  const sent = page.waitForResponse((answer) => answer.request().postData()?.includes('something') === true);
  await page.getByRole('button', { name: 'Save', exact: true }).tap();
  await expect(page.getByRole('button', { name: 'Saved', exact: true })).toBeVisible();
  await closeSheet(page);
  await expect(word(page, after)).toHaveCSS('background-color', GREEN);

  await sent;
  const other = await browser.newContext({ ...contextOptions, serviceWorkers: 'block' });
  const tablet = await other.newPage();
  await fakeServer(tablet, undefined, storage);
  await tablet.goto(`${HOME}/library`);
  await logIn(tablet, { stay: true });
  await tablet.getByRole('button', { name: 'Download Der Zug' }).tap();
  await expect(tablet.getByText('On this device')).toBeVisible();
  await tablet.getByRole('button', { name: /^Der Zug/ }).tap();
  await expect(word(tablet, first)).toHaveCSS('background-color', GREEN);
  await expect(word(tablet, after)).toHaveCSS('background-color', GREEN);
  await other.close();
});
