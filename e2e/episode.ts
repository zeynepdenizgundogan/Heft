import { expect, type Page } from '@playwright/test';

import { HOME } from './address';
import { createStorage, fakeServer, logIn } from './server';

const FEED = 'https://feed.example/easy.xml?a=1&b=2';
const SENTENCES = Array.from({ length: 60 }, (_, index) => ({
  start: index * 2,
  end: index * 2 + 2,
  text: index === 1 ? 'Manuel wartet am Bahnhof.' : `Das ist der ${index + 1}. Satz im Gespräch.`,
}));
const GLOSSARY = { Bahnhof: { word: 'der Bahnhof', meaning: 'train station' } };

/** Two minutes of a quiet hum as a WAV file. */
export function hum(): Buffer {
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

/** The same answers as the real helper. */
const ANSWERS: Record<string, unknown> = {
  find: [{ title: 'Easy German', author: 'Cari und Manuel', feed: FEED }],
  episodes: [{ id: 'ep/1', title: '720: Anschluss finden', date: '2026-12-19', seconds: 120 }],
  audio: { path: '/tmp/gradio/x/episode.mp3' },
  transcribe: { sentences: SENTENCES, glossary: GLOSSARY },
};

function podcastHelper(path: string) {
  const [, name = '', event] = /^\/call\/(\w+)(\/e1)?$/.exec(path) ?? [];
  if (!event) return { json: { event_id: 'e1' } };
  return { body: `event: complete\ndata: ${JSON.stringify([ANSWERS[name]])}\n\n` };
}

/** Logs in and prepares an episode, which then is open. */
export async function prepareEpisode(page: Page, storage = createStorage()) {
  await fakeServer(page, podcastHelper, storage, hum());
  await page.goto(`${HOME}/`);
  await logIn(page, { stay: true });
  await page.getByRole('tab', { name: 'Library' }).tap();
  await page.getByRole('button', { name: 'Find a podcast' }).tap();
  await page.getByLabel('Podcast name').fill('Easy German');
  await page.getByRole('button', { name: 'Search' }).tap();
  await page.getByRole('button', { name: /Cari und Manuel/ }).tap();
  await page.getByRole('button', { name: /720: Anschluss finden/ }).tap();
  await page.getByRole('button', { name: 'Transcribe' }).tap();
  await expect(page.getByRole('link', { name: 'Bahnhof' })).toBeVisible();
}

/** Goes to the library and keeps the audio of the episode on this device. */
export async function downloadEpisode(page: Page) {
  await page.goto(`${HOME}/library`);
  await page.getByRole('button', { name: 'Download 720: Anschluss finden' }).tap();
  await expect(page.getByText('On this device')).toBeVisible();
}
