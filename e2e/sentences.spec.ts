import { expect, type Locator, type Page } from '@playwright/test';

import { HOME } from './address';
import { createStorage, fakeServer, logIn, test } from './server';

const GREEN = 'rgb(189, 235, 196)';

/** Marks from the middle of one word to the middle of another, as with a mouse. */
async function mark(page: Page, from: Locator, to: Locator) {
  const middle = async (word: Locator) => {
    const box = (await word.boundingBox())!;
    return [box.x + box.width / 2, box.y + box.height / 2] as const;
  };
  await page.mouse.move(...(await middle(from)));
  await page.mouse.down();
  await page.mouse.move(...(await middle(to)), { steps: 8 });
  await page.mouse.up();
}

test('a marked part of a text is kept, stays colored, and reaches the other device', async ({
  page,
  browser,
  contextOptions,
}) => {
  const storage = createStorage();
  await fakeServer(page, undefined, storage);
  await page.goto(`${HOME}/reader/das-rote-heft`);
  await logIn(page, { stay: true });
  const word = (name: string, on = page) => on.getByRole('link', { name, exact: true }).first();
  await expect(word('Montag')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);

  // Marking inside of one word must not open it.
  const box = (await word('Bahnhof').boundingBox())!;
  await page.mouse.move(box.x + 5, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width - 5, box.y + box.height / 2, { steps: 5 });
  await page.mouse.up();
  await expect(page.getByRole('button', { name: 'Add to notebook' })).toBeVisible();
  await expect(page.getByLabel('Meaning', { exact: true })).toBeHidden();

  await mark(page, word('Montag'), word('spät'));
  await expect(page.getByLabel('Meaning', { exact: true })).toBeHidden();
  await page.getByRole('button', { name: 'Add to notebook' }).tap();
  await expect(page.getByText('Montag ist Jonas zu spät', { exact: true })).toBeVisible();
  await page.getByRole('radio', { name: 'Green' }).tap();
  await page.getByLabel('My note').fill('the verb is second');
  await page.getByRole('button', { name: 'Add to notebook' }).tap();
  await expect(word('ist')).toHaveCSS('background-color', GREEN);
  await expect(word('Am')).not.toHaveCSS('background-color', GREEN);

  // A short tap still opens the word.
  await word('Bahnhof').tap();
  await expect(page.getByLabel('Meaning', { exact: true })).toHaveValue('train station');
  await page.getByRole('button', { name: 'Close' }).tap({ position: { x: 20, y: 20 } });

  await page.reload();
  await expect(word('spät')).toHaveCSS('background-color', GREEN);

  const other = await browser.newContext({ ...contextOptions, serviceWorkers: 'block' });
  const tablet = await other.newPage();
  await fakeServer(tablet, undefined, storage);
  await tablet.goto(`${HOME}/notebook`);
  await logIn(tablet, { stay: true });
  await tablet.getByRole('tab', { name: 'Sentences' }).tap();
  await expect(tablet.getByText('the verb is second')).toBeVisible();
  await tablet.goto(`${HOME}/reader/das-rote-heft`);
  await expect(word('Montag', tablet)).toHaveCSS('background-color', GREEN);

  // "All words" on Today shows the words, also when sentences were open before.
  await page.goto(`${HOME}/reader/das-rote-heft`);
  await word('Bahnhof').tap();
  await page.getByRole('button', { name: 'Save', exact: true }).tap();
  await expect(page.getByRole('button', { name: 'Saved', exact: true })).toBeVisible();
  await page.goto(`${HOME}/notebook`);
  await page.getByRole('tab', { name: 'Sentences' }).tap();
  await expect(page.getByText('the verb is second')).toBeVisible();
  await page.getByRole('tab', { name: 'Today' }).tap();
  await page.getByRole('button', { name: 'All words' }).tap();
  await expect(page.getByRole('tab', { name: 'Words' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByText('the verb is second')).toBeHidden();
  await other.close();
});
