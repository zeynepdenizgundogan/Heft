import { expect } from '@playwright/test';

import { HOME } from './address';
import { fakeServer, logIn, test } from './server';

const intro = 'Log in to open your notebook.';

test('without the box, a reload keeps the login and closing Heft ends it', async ({ page, context }) => {
  await fakeServer(page);
  await page.goto(`${HOME}/notebook`);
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
