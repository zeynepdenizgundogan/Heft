import type { Locator, Page } from '@playwright/test';

export const GREEN = 'rgb(189, 235, 196)';

/** Playwright's own `boundingBox` is wrong for text in columns that were scrolled. */
const middle = (word: Locator) =>
  word.evaluate((element) => {
    const { x, y, width, height } = element.getBoundingClientRect();
    return [x + width / 2, y + height / 2] as const;
  });

/** Marks from the middle of one word to the middle of another, as with a mouse. */
export async function mark(page: Page, from: Locator, to: Locator) {
  await page.mouse.move(...(await middle(from)));
  await page.mouse.down();
  await page.mouse.move(...(await middle(to)), { steps: 8 });
  await page.mouse.up();
}
