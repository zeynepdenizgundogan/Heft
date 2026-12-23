import { expect, test, type Page } from '@playwright/test';

import { HOME } from './address';

const SPACE = 'https://someone-heft-podcast-helper.hf.space/gradio_api';
const FEED = 'https://feed.example/easy.xml?a=1&b=2';
const SENTENCES = Array.from({ length: 60 }, (_, index) => ({
  start: index * 2,
  end: index * 2 + 2,
  text: index === 1 ? 'Manuel wartet am Bahnhof.' : `Das ist der ${index + 1}. Satz im Gespräch.`,
}));
const GLOSSARY = { Bahnhof: { word: 'der Bahnhof', meaning: 'train station' } };

// In Playwright's WebKit the fake helper below is skipped once a service worker is active, and the
// test would talk to the real Hugging Face. So opening offline is tested in Chrome only.
test.use({
  serviceWorkers: async ({ browserName }, provide) => {
    await provide(browserName === 'chromium' ? 'allow' : 'block');
  },
});

/** Two minutes of a quiet hum as a WAV file. */
function hum(): Buffer {
  const rate = 8000;
  const samples = Buffer.from(
    Uint8Array.from({ length: 120 * rate }, (_, i) => 128 + 6 * Math.sin((i * 2 * Math.PI * 220) / rate)),
  );
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + samples.length, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(rate, 28);
  header.writeUInt16LE(1, 32);
  header.writeUInt16LE(8, 34);
  header.write('data', 36);
  header.writeUInt32LE(samples.length, 40);
  return Buffer.concat([header, samples]);
}

/** Plays the part of Hugging Face, with the same answers as the real helper. */
async function fakeHelper(page: Page) {
  const answers: Record<string, unknown> = {
    find: [{ title: 'Easy German', author: 'Cari und Manuel', feed: FEED }],
    episodes: [{ id: 'ep/1', title: '720: Anschluss finden', date: '2026-12-19', seconds: 120 }],
    audio: { path: '/tmp/gradio/x/episode.mp3', url: 'https://elsewhere.example/x.mp3' },
    transcribe: { sentences: SENTENCES, glossary: GLOSSARY },
  };
  // Safari does not let "*" stand for the Authorization header. The real servers name it too.
  const headers = {
    'access-control-allow-origin': '*',
    'access-control-allow-headers': 'authorization,content-type',
  };
  await page.route('https://huggingface.co/api/**', (route) =>
    route.fulfill({
      headers,
      json: route.request().url().endsWith('whoami-v2')
        ? { name: 'someone' }
        : { stage: 'RUNNING' },
    }),
  );
  await page.route(`${SPACE}/**`, async (route) => {
    const request = route.request();
    if (request.method() === 'OPTIONS') return route.fulfill({ headers });
    expect(request.headers().authorization).toBe('Bearer hf_test');
    if (request.url().includes('/file=')) return route.fulfill({ headers, body: hum() });
    const [, name = '', event] = /\/call\/(\w+)(\/e1)?$/.exec(request.url()) ?? [];
    if (!event) return route.fulfill({ headers, json: { event_id: 'e1' } });
    const body = `event: complete\ndata: ${JSON.stringify([answers[name]])}\n\n`;
    return route.fulfill({ headers, contentType: 'text/event-stream', body });
  });
}

async function prepareEpisode(page: Page) {
  await page.getByRole('tab', { name: 'Library' }).tap();
  await page.getByRole('button', { name: 'Find a podcast' }).tap();
  await page.getByLabel('Access token').fill('hf_test');
  await page.getByRole('button', { name: 'Connect' }).tap();
  await expect(page.locator('body')).toContainText('Podcast name');
  await page.getByLabel('Podcast name').fill('Easy German');
  await page.getByRole('button', { name: 'Search' }).tap();
  await page.getByRole('button', { name: /Cari und Manuel/ }).tap();
  await page.getByRole('button', { name: /720: Anschluss finden/ }).tap();
  await page.getByRole('button', { name: 'Transcribe' }).tap();
  await expect(page.getByRole('link', { name: 'Bahnhof' })).toBeVisible();
}

test('an episode is prepared once, then opens and plays without internet', async ({
  page,
  context,
  browserName,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await fakeHelper(page);
  await page.goto(`${HOME}/`);
  await prepareEpisode(page);
  if (browserName === 'chromium') {
    await page.evaluate(() => navigator.serviceWorker.ready);
    await context.setOffline(true);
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
    const next = page.getByRole('button', { name: 'Current sentence: Das ist der 7. Satz' });
    await expect(next).toBeVisible({ timeout: 8000 });
    await page.getByRole('button', { name: 'Pause' }).tap();
  }

  await page.getByRole('button', { name: 'Delete episode' }).tap();
  await page.getByRole('button', { name: 'Delete episode' }).last().tap();
  await page.getByRole('tab', { name: 'Library' }).tap();
  await expect(page.getByText('No episodes yet')).toBeVisible();
  await page.getByRole('tab', { name: 'Words' }).tap();
  await expect(page.getByRole('button', { name: 'Delete der Bahnhof' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('the page follows the sound until it is scrolled by hand', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Needs a browser that plays sound without a sound card.');
  await fakeHelper(page);
  await page.goto(`${HOME}/`);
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
