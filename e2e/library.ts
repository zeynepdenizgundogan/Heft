import { expect, type Page } from '@playwright/test';

import { HOME } from './address';
import type { makePdf } from './pdf';
import { fakeServer, logIn, type createStorage } from './server';

export async function openLibrary(page: Page, storage: ReturnType<typeof createStorage>) {
  await fakeServer(page, undefined, storage);
  await page.goto(`${HOME}/library`);
  await logIn(page, { stay: true });
}

export async function choose(page: Page, name: string, buffer: ReturnType<typeof makePdf>) {
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Add a book' }).tap();
  await (await chooser).setFiles({ name, mimeType: 'application/pdf', buffer });
}

/** Adds "Der_Zug.pdf" and opens it. */
export async function addAndOpen(page: Page, buffer: ReturnType<typeof makePdf>, title = 'Der Zug') {
  await choose(page, `${title}.pdf`, buffer);
  await page.getByRole('button', { name: 'Add book' }).tap({ timeout: 60_000 });
  await expect(page.getByText('On this device')).toBeVisible();
  await page.getByRole('button', { name: new RegExp(`^${title}`) }).tap();
  await expect(page.getByRole('region', { name: title })).toBeVisible();
}

export const closeSheet = (page: Page) =>
  page.getByRole('button', { name: 'Close' }).tap({ position: { x: 20, y: 20 } });

/** The words of an open book that are on the screen now. */
export const wordsOnScreen = (page: Page, title = 'Der Zug') =>
  page.getByRole('region', { name: title }).evaluate((area) => {
    const edge = area.getBoundingClientRect();
    return [...area.querySelectorAll('[role=link]')]
      .filter((word) => {
        const box = word.getClientRects()[0]!;
        const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
        return x > edge.left && x < edge.right && y > edge.top && y < edge.bottom;
      })
      .map((word) => word.textContent!);
  });
