import { expect, type Page } from '@playwright/test';

import { addAndOpen, openLibrary, wordsOnScreen } from './library';
import { makePdf } from './pdf';
import { createStorage, test } from './server';

const letters = (number: number) => String(number).replace(/\d/g, (digit) => 'abcdefghij'[Number(digit)]!);
/** Every word is there once, so a lost or doubled one is found. */
const WORDS = Array.from({ length: 2600 }, (_, index) => `w${letters(index).padStart(4, 'a')}`);
const PAGES = Array.from({ length: 20 }, (_, page) => {
  const words = WORDS.slice(page * 130, (page + 1) * 130);
  // The seventh line is short, so a paragraph ends there.
  const ends = [10, 20, 30, 40, 50, 60, 65, 75, 85, 95, 105, 115, 125, 130];
  const lines = ends.map((end, line) => words.slice(ends[line - 1] ?? 0, end).join(' '));
  return { lines: [...lines.slice(0, 6), `${lines[6]}.`, ...lines.slice(7), '', `${page + 5}`] };
});

const next = (page: Page) => page.getByRole('button', { name: 'Next page' });
const place = async (page: Page) =>
  Number(await page.getByLabel(/^Page \d+ of 20$/).evaluate((label) => label.textContent!.split(' ')[0]));
const firstWord = async (page: Page) => WORDS.indexOf((await wordsOnScreen(page))[0]!);
/** Waits until the screen has stopped moving. */
async function settled(page: Page) {
  let before = '';
  await expect(async () => {
    const now = (await wordsOnScreen(page)).join(' ');
    const same = now === before && now !== '';
    before = now;
    expect(same).toBe(true);
  }).toPass({ intervals: [200] });
}

async function open(page: Page, pages: Parameters<typeof makePdf>[0]) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openLibrary(page, createStorage());
  await addAndOpen(page, makePdf(pages));
}

test('page by page, every word is on exactly one screen', async ({ page }) => {
  await open(page, PAGES);
  const seen: string[] = [];
  for (let turns = 0; seen.length < WORDS.length && turns < 80; turns++) {
    const words = await wordsOnScreen(page);
    expect(words[0]).toBe(WORDS[seen.length]);
    seen.push(...words);
    await next(page).tap();
  }
  expect(seen).toEqual(WORDS);
  expect(await place(page)).toBe(20);
  await page.getByRole('button', { name: 'Previous page' }).tap();
  expect((await wordsOnScreen(page)).at(-1)).not.toBe(WORDS.at(-1));
});

test('a swipe and the arrow keys turn the page too', async ({ page, browserName }) => {
  await open(page, PAGES);
  const swipe = (from: number, to: number) =>
    page.getByRole('region', { name: 'Der Zug' }).evaluate(
      (area, [start, end]) => {
        const send = (type: string, x: number) => {
          const touch = new Touch({ identifier: 1, target: area, clientX: x, clientY: 300 });
          area.dispatchEvent(new TouchEvent(type, { bubbles: true, touches: type === 'touchend' ? [] : [touch], changedTouches: [touch] }));
        };
        send('touchstart', start!);
        send('touchend', end!);
      },
      [from, to],
    );
  const start = await firstWord(page);
  await page.keyboard.press('ArrowRight');
  const second = await firstWord(page);
  expect(second).toBeGreaterThan(start);
  await page.keyboard.press('ArrowLeft');
  expect(await firstWord(page)).toBe(start);
  // Only Safari on a real device can make such touches by itself.
  if (browserName === 'webkit') return;
  await swipe(300, 100);
  expect(await firstWord(page)).toBe(second);
  await swipe(100, 300);
  expect(await firstWord(page)).toBe(start);
});

test('the arrow keys do not turn the page behind a sheet, not even while it fades in', async ({ page }) => {
  await open(page, PAGES);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.reload();
  await settled(page);
  const start = await firstWord(page);
  await page.getByRole('button', { name: /^Delete/ }).tap();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await page.getByRole('button', { name: 'Close' }).tap({ position: { x: 20, y: 20 } });
  await settled(page);
  expect(await firstWord(page)).toBe(start);
});

test('the place stays after a change of the size or the view, and after the original page', async ({ page }) => {
  await open(page, PAGES);
  for (let turns = 0; turns < 12; turns++) await next(page).tap();
  const [here, onPage] = [await firstWord(page), await place(page)];
  const isHere = async () => {
    await settled(page);
    expect(await wordsOnScreen(page)).toContain(WORDS[here]);
    expect(await place(page)).toBe(onPage);
  };
  await page.getByRole('button', { name: 'Larger text' }).tap();
  await isHere();
  await page.getByRole('button', { name: 'Smaller text' }).tap();
  await isHere();
  await page.getByRole('button', { name: 'Original page' }).tap();
  await expect(page.getByLabel(`Page ${onPage} of 20`)).toBeVisible();
  await expect(page.locator('canvas')).toBeVisible();
  await page.getByRole('button', { name: 'Back' }).tap();
  await isHere();
  expect(await firstWord(page)).toBe(here);
  await page.getByRole('button', { name: 'Read by scrolling' }).tap();
  await isHere();
  expect(await firstWord(page)).toBe(here);
  await expect(next(page)).toHaveCount(0);
  await page.setViewportSize({ width: 844, height: 390 });
  await isHere();
  await page.getByRole('button', { name: 'Read page by page' }).tap();
  await isHere();
});

test('by scrolling, the whole book goes by without a jump, and back again', async ({ page }) => {
  await open(page, PAGES);
  await page.getByRole('button', { name: 'Read by scrolling' }).tap();
  await settled(page);
  const scroll = async (by: number) => {
    const before = await wordsOnScreen(page);
    await page.getByRole('region', { name: 'Der Zug' }).evaluate((area, distance) => area.scrollBy(0, distance), by);
    const words = await wordsOnScreen(page);
    // Then other sections are put around this one. The text must not move.
    await page.waitForTimeout(250);
    expect(await wordsOnScreen(page)).toEqual(words);
    return { before, words };
  };
  const seen = new Set(await wordsOnScreen(page));
  for (let turns = 0; !seen.has(WORDS.at(-1)!) && turns < 80; turns++) {
    const { before, words } = await scroll(600);
    expect(words).toContain(before.at(-1));
    words.forEach((word) => seen.add(word));
  }
  expect([...seen]).toEqual(WORDS);
  await expect(page.getByLabel('Page 20 of 20')).toBeVisible();
  for (let turns = 0; (await wordsOnScreen(page))[0] !== WORDS[0] && turns < 80; turns++) {
    const { before, words } = await scroll(-600);
    expect(words).toContain(before[0]);
  }
  await expect(page.getByLabel('Page 1 of 20')).toBeVisible();
});

test('opening a book does not change the page', async ({ page }) => {
  await open(page, PAGES);
  await page.getByRole('button', { name: 'Read by scrolling' }).tap();
  for (let turns = 0; (await place(page)) < 19 && turns < 80; turns++) {
    await page.getByRole('region', { name: 'Der Zug' }).evaluate((area) => area.scrollBy(0, 300));
    await page.waitForTimeout(200);
  }
  const onPage = await place(page);
  for (const view of ['Read page by page', 'Read by scrolling']) {
    await page.getByRole('button', { name: 'Back' }).tap();
    await expect(page.getByText(new RegExp(`Page ${onPage}$`))).toBeVisible();
    await page.getByRole('button', { name: /^Der Zug/ }).tap();
    await settled(page);
    expect(await place(page)).toBe(onPage);
    expect(await wordsOnScreen(page)).toContain(WORDS[(onPage - 1) * 130]);
    await page.getByRole('button', { name: view }).tap();
    await settled(page);
  }
});

test('scrolling goes on through chapters that are shorter than the screen', async ({ page }) => {
  const chapters = Array.from({ length: 20 }, (_, index) => ({
    lines: [`#Kapitel ${index + 1}`, 'Der Mann wartet am Bahnhof auf den Zug.'],
  }));
  await open(page, chapters);
  await page.getByRole('button', { name: 'Read by scrolling' }).tap();
  const area = page.getByRole('region', { name: 'Der Zug' });
  for (let turns = 0; turns < 12; turns++) {
    await area.evaluate((element) => element.scrollBy(0, 400));
    await page.waitForTimeout(200);
  }
  await expect(page.getByRole('heading', { name: 'Kapitel 20' })).toBeInViewport();
  await expect(page.getByLabel('Page 20 of 20')).toBeVisible();
  for (let turns = 0; turns < 12; turns++) {
    await area.evaluate((element) => element.scrollBy(0, -400));
    await page.waitForTimeout(200);
  }
  await expect(page.getByRole('heading', { name: 'Kapitel 1', exact: true })).toBeInViewport();
});
