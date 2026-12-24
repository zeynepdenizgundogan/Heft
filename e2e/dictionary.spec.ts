import { readFileSync } from 'node:fs';
import { expect, type Page } from '@playwright/test';

import { SERVER } from '../src/data/heftServer/ask';
import { HOME } from './address';
import { fakeServer, goOffline, logIn, test } from './server';

/** Everything in the real files, which has the words that the test taps. */
const DICTIONARY: Record<string, unknown> = Object.assign(
  {},
  ...Array.from({ length: 1024 }, (_, file) =>
    JSON.parse(readFileSync(`worker/dictionary/${file}.json`, 'utf8')),
  ),
);

const tapWord = (page: Page, word: string) => page.getByRole('link', { name: word, exact: true }).first().tap();
const closeSheet = (page: Page) => page.getByRole('button', { name: 'Close' }).tap({ position: { x: 20, y: 20 } });

test('a tapped word is explained by the dictionary, and stays in the notebook with notes', async ({
  page,
  browserName,
}) => {
  await fakeServer(page);
  await page.route(`${SERVER}/words`, (route) => {
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization,content-type' };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ headers });
    const { words } = route.request().postDataJSON() as { words: string[] };
    const known = words.filter((word) => Object.hasOwn(DICTIONARY, word));
    return route.fulfill({ headers, json: Object.fromEntries(known.map((word) => [word, DICTIONARY[word]])) });
  });
  await page.goto(`${HOME}/reader/das-rote-heft`);
  await logIn(page);

  await tapWord(page, 'Bahnhof');
  await expect(page.getByRole('heading', { name: 'der Bahnhof' })).toBeVisible();
  const example = 'Please wait for me at the station.';
  await expect(page.getByText(example)).toBeVisible();
  await page.getByLabel('My notes').fill('am Bahnhof');
  await page.getByRole('button', { name: 'Save', exact: true }).tap();
  await expect(page.getByRole('button', { name: 'Saved', exact: true })).toBeVisible();
  await closeSheet(page);
  await page.getByRole('button', { name: 'Back' }).tap();
  await page.getByRole('tab', { name: 'Notebook' }).tap();

  if (browserName === 'chromium') {
    await page.unroute(`${SERVER}/words`);
    await goOffline(page);
  }
  await page.getByRole('button', { name: 'der Bahnhof', exact: true }).tap();
  await expect(page.getByText(example)).toBeVisible();
  await expect(page.getByLabel('My notes')).toHaveValue('am Bahnhof');
  await page.getByLabel('My notes').fill('zum Bahnhof');
  await page.getByRole('button', { name: 'Save notes' }).tap();
  await expect(page.getByRole('button', { name: 'Notes saved' })).toBeVisible();
  await closeSheet(page);
  await expect(page.getByRole('button', { name: 'der Bahnhof', exact: true })).toHaveCount(1);
});
