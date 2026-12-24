import { expect } from '@playwright/test';

import { HOME } from './address';
import { fakeServer, logIn, test } from './server';

const intro = 'Log in to open your notebook.';

test('without the box, a reload keeps the login and closing Heft ends it', async ({ page, context }) => {
  await fakeServer(page);
  await page.goto(`${HOME}/words`);
  await expect(page.getByText(intro)).toBeVisible();
  // Password managers look for these.
  await expect(page.locator('form input[autocomplete="username"]')).toBeVisible();
  await expect(page.locator('form input[autocomplete="current-password"]')).toBeVisible();

  await logIn(page, { password: 'something else' });
  await expect(page.getByText('Email or password is not right. Try again.')).toBeVisible();
  await logIn(page);
  await expect(page.getByText('Your notebook is empty')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Your notebook is empty')).toBeVisible();

  await page.close();
  const reopened = await context.newPage();
  await reopened.goto(`${HOME}/`);
  await expect(reopened.getByText(intro)).toBeVisible();
});

test('a new version leaves the files of the last one for a Heft that is still open', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'see server.ts');
  // A picture, so the app and its service worker do not start yet.
  await page.goto(`${HOME}/icon.png`);
  await page.evaluate(async (old) => {
    for (const name of ['heft-1', 'heft-2']) await (await caches.open(name)).put(old, new Response(name));
  }, `${HOME}/old.js`);
  await page.goto(`${HOME}/`);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => caches.keys())).toHaveLength(2);
  const answer = await page.evaluate(async (old) => (await fetch(old)).text(), `${HOME}/old.js`);
  expect(answer).toBe('heft-2');
});

test('with the box, Heft opens without logging in, also offline, until the user logs out', async ({
  page,
  context,
  browserName,
}) => {
  await fakeServer(page);
  await page.goto(`${HOME}/`);
  await logIn(page, { stay: true });
  await expect(page.getByRole('button', { name: 'Account' })).toBeVisible();
  if (browserName === 'chromium') {
    await page.evaluate(() => navigator.serviceWorker.ready);
    await context.setOffline(true);
  }

  await page.close();
  const reopened = await context.newPage();
  await fakeServer(reopened);
  await reopened.goto(`${HOME}/`);
  await reopened.getByRole('button', { name: 'Account' }).tap();
  await expect(reopened.getByText('owner@example.com')).toBeVisible();
  await reopened.getByRole('button', { name: 'Log out' }).tap();
  await expect(reopened.getByText(intro)).toBeVisible();
  await reopened.reload();
  await expect(reopened.getByText(intro)).toBeVisible();
});
