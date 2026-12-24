import type { Locator, Page } from '@playwright/test';

export const YELLOW = 'rgb(255, 229, 138)';
export const GREEN = 'rgb(189, 235, 196)';

/** The middle of a word. Playwright's own `boundingBox` is wrong for text in columns that were scrolled. */
export const placeOf = (word: Locator) =>
  word.evaluate((element) => {
    const { x, y, width, height } = element.getBoundingClientRect();
    return [x + width / 2, y + height / 2] as const;
  });

/** Marks from the middle of one word to the middle of another, as with a mouse. */
export async function mark(page: Page, from: Locator, to: Locator) {
  await page.mouse.move(...(await placeOf(from)));
  await page.mouse.down();
  await page.mouse.move(...(await placeOf(to)), { steps: 8 });
  await page.mouse.up();
}
