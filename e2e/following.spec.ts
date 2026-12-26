import { expect, type Page } from '@playwright/test';

import { prepareEpisode } from './episode';
import { test } from './server';

test.skip(({ browserName }) => browserName !== 'chromium', 'Needs a browser that plays sound without a sound card.');

/** A finger on the transcript that moves up, and then stays for a while before it leaves. */
async function finger(page: Page, { up, rest = 0 }: { up: number; rest?: number }) {
  const session = await page.context().newCDPSession(page);
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', y?: number) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints: y === undefined ? [] : [{ x: 380, y }] });
  await send('touchStart', 600);
  for (let moved = 0; moved < up; moved += 20) await send('touchMove', 600 - moved);
  await page.waitForTimeout(rest);
  await send('touchEnd');
}

const current = (page: Page) => page.getByRole('button', { name: /^Current sentence/ });
const back = (page: Page) => page.getByRole('button', { name: 'Back to current sentence' });

test('the transcript moves with the sound, also below a finger that rests on it', async ({ page }) => {
  await prepareEpisode(page);
  await page.getByRole('button', { name: 'Play', exact: true }).tap();
  // Two sentences later, each of two seconds.
  await finger(page, { up: 0, rest: 4500 });
  await expect(back(page)).toBeHidden();
  await expect.poll(() => page.getByTestId('transcript').evaluate((list) => list.scrollTop)).toBeGreaterThan(0);
  await expect(current(page)).toBeInViewport();
});

test('after scrolling by hand, the transcript comes back to the sound by itself', async ({ page }) => {
  await prepareEpisode(page);
  await page.getByRole('button', { name: 'Play', exact: true }).tap();
  for (let times = 0; times < 3; times++) await finger(page, { up: 500 });
  await expect(back(page)).toBeVisible();
  await expect(current(page)).not.toBeInViewport();
  await expect(back(page)).toBeHidden({ timeout: 9000 });
  await expect(current(page)).toBeInViewport();
});
