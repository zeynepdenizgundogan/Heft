import { expect } from '@playwright/test';

import { HOME } from './address';
import { mark, YELLOW } from './marking';
import { fakeServer, goOffline, logIn, test } from './server';

test('the grammar of a kept sentence is explained, also without internet', async ({ page }) => {
  await fakeServer(page);
  await page.goto(`${HOME}/reader/das-rote-heft`);
  await logIn(page, { stay: true });
  const word = (name: string) => page.getByRole('link', { name, exact: true }).first();
  await expect(word('Montag')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await mark(page, word('Am'), word('spät'));
  await page.getByRole('button', { name: 'Add to notebook' }).tap();
  // A new sentence is added first and explained later.
  await expect(page.getByRole('heading', { name: 'Grammar' })).toBeHidden();
  await page.getByRole('button', { name: 'Add to notebook' }).tap();
  // It is stored when it has its color.
  await expect(word('Montag')).toHaveCSS('background-color', YELLOW);

  await page.goto(`${HOME}/notebook?section=sentences`);
  const kept = page.getByRole('button', { name: /^Am Montag ist Jonas/ });
  await expect(kept).toBeVisible();
  await goOffline(page);
  await kept.tap();
  await expect(page.getByRole('heading', { name: 'Grammar' })).toBeVisible();
  const topic = page.getByRole('button', { name: /^Two-way preposition, here with dative/ });
  await expect(topic).toContainText('Am Montag');
  await topic.tap();
  await expect(topic).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByText(/the dative says where something is/)).toBeVisible();
});
