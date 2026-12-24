import { expect } from '@playwright/test';

import { HOME } from './address';
import { downloadEpisode, prepareEpisode } from './episode';
import { goOffline, test } from './server';

test('an episode is prepared and downloaded, then opens and plays without internet', async ({
  page,
  browserName,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await prepareEpisode(page);
  await downloadEpisode(page);
  if (browserName === 'chromium') {
    await page.evaluate(() => navigator.serviceWorker.ready);
    await goOffline(page);
  }
  await page.goto(`${HOME}/`);
  await page.getByRole('button', { name: /Continue listening/ }).tap();

  await page.getByRole('link', { name: 'Bahnhof' }).tap();
  await expect(page.getByLabel('Meaning', { exact: true })).toHaveValue('train station');
  await page.getByRole('button', { name: 'Save', exact: true }).tap();
  await expect(page.getByRole('button', { name: 'Saved', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Close' }).tap({ position: { x: 20, y: 20 } });

  if (browserName === 'chromium') {
    await page.getByRole('button', { name: 'Play from: Das ist der 6. Satz' }).tap();
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
    await page.getByRole('button', { name: 'Speed: 1×' }).tap();
    await page.getByRole('radio', { name: '1.5×' }).tap();
    await expect(page.getByRole('button', { name: 'Speed: 1.5×' })).toBeVisible();
    const next = page.getByRole('button', { name: 'Current sentence: Das ist der 7. Satz' });
    await expect(next).toBeVisible({ timeout: 8000 });
    await page.getByRole('button', { name: 'Pause' }).tap();
  }

  await page.getByRole('button', { name: 'Delete episode' }).tap();
  await page.getByRole('button', { name: 'Delete everywhere' }).tap();
  await page.getByRole('tab', { name: 'Library' }).tap();
  await expect(page.getByText('No episodes yet')).toBeVisible();
  await page.getByRole('tab', { name: 'Notebook' }).tap();
  await expect(page.getByRole('button', { name: 'Delete der Bahnhof' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('the page follows the sound until it is scrolled by hand', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Needs a browser that plays sound without a sound card.');
  await prepareEpisode(page);
  const far = page.getByRole('button', { name: 'Play from: Das ist der 45. Satz' });
  const list = page.getByTestId('transcript');
  await list.hover();
  await page.mouse.wheel(0, 300);
  await expect(async () => {
    await list.evaluate((element) => element.scrollTo(0, element.scrollHeight));
    await expect(far).toBeAttached({ timeout: 300 });
  }).toPass();
  await expect(page.getByRole('button', { name: 'Back to current sentence' })).toBeVisible();
  await page.getByRole('button', { name: 'Back to current sentence' }).tap();
  await expect(page.getByRole('button', { name: 'Current sentence: Das ist der 1. Satz' })).toBeInViewport();
  await expect(page.getByRole('button', { name: 'Back to current sentence' })).toBeHidden();

  // Opening the episode again shows the sentence where the user stopped.
  await list.hover();
  await page.mouse.wheel(0, 300);
  await expect(async () => {
    await list.evaluate((element) => element.scrollTo(0, element.scrollHeight));
    await expect(far).toBeAttached({ timeout: 300 });
  }).toPass();
  await far.tap();
  await page.getByRole('button', { name: 'Pause' }).tap();
  await page.goto(`${HOME}/`);
  await page.getByRole('button', { name: /Continue listening/ }).tap();
  await expect(page.getByRole('button', { name: 'Current sentence: Das ist der 45. Satz' })).toBeInViewport();
});
