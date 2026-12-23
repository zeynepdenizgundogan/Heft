/** Two devices with real storage, and a stand-in for the server. */
import 'fake-indexeddb/auto';

import { openIndexedDbRepositories } from '../indexeddb/repositories';
import type { Episode, EpisodeFiles, Repositories, SavedWord, SharedNotebook } from '../types';
import { fakeServer } from './fakeServer';
import { createSync, type Sync } from './sync';

const SESSION = { email: 'owner@example.com', token: 'secret' };

const word = (id: string, text = id): SavedWord => ({
  id, word: text, meaning: 'train', sentence: 'Der Zug war voll.', textId: 't', createdAt: 1,
});
const episode = (id: string, addedAt = 1): Episode => ({
  id, addedAt, title: id, podcast: 'Easy German', date: null, seconds: 60, feed: 'https://feed.example',
  feedId: id, position: 0, listenedAt: 0, source: '', license: '', visibility: 'personal',
});
const files = (): EpisodeFiles => ({
  transcript: { sentences: [{ start: 0, end: 1, text: 'Hallo!' }], glossary: {} },
  audio: new Uint8Array([1, 2, 3]).buffer,
});

let count = 0;
interface Device extends Repositories {
  sync: () => ReturnType<Sync>;
  onNews: jest.Mock;
}
async function device(notebook: SharedNotebook): Promise<Device> {
  const repositories = await openIndexedDbRepositories(`device-${count++}`);
  const sync = createSync(repositories, notebook);
  const onNews = jest.fn();
  return { ...repositories, onNews, sync: () => sync(SESSION, { onNews }) };
}
const wordIds = async ({ words }: Device) => (await words.list()).map(({ id }) => id).sort();

let server: ReturnType<typeof fakeServer>;
let phone: Device;
let tablet: Device;
beforeEach(async () => {
  server = fakeServer();
  phone = await device(server.notebook);
  tablet = await device(server.notebook);
});

it('brings the words of both devices together, and removes a deleted one from both', async () => {
  await phone.words.put(word('a'));
  await tablet.words.put(word('b'));
  await phone.sync();
  await tablet.sync();
  expect(tablet.onNews).toHaveBeenCalledTimes(1);
  await phone.sync();
  expect([await wordIds(phone), await wordIds(tablet)]).toEqual([['a', 'b'], ['a', 'b']]);

  await tablet.words.remove('a');
  await tablet.sync();
  await phone.sync();
  expect(await wordIds(phone)).toEqual(['b']);
  phone.onNews.mockClear();
  await phone.sync();
  expect(phone.onNews).not.toHaveBeenCalled();
});

it('keeps a word once when both devices saved it before they knew each other', async () => {
  await phone.words.put(word('phone', 'der Zug'));
  await tablet.words.put(word('tablet', 'der Zug'));
  await phone.sync();
  await tablet.sync();
  await phone.sync();
  expect([await wordIds(phone), await wordIds(tablet)]).toEqual([['phone'], ['phone']]);
});

it('sends what happened without internet later, and nothing is lost', async () => {
  await phone.words.put(word('a'));
  await phone.sync();
  await tablet.sync();
  server.state.offline = true;
  await tablet.words.remove('a');
  await tablet.words.put(word('b'));
  await expect(tablet.sync()).rejects.toMatchObject({ problem: 'offline' });
  expect(await wordIds(tablet)).toEqual(['b']);
  server.state.offline = false;
  await tablet.sync();
  await phone.sync();
  expect(await wordIds(phone)).toEqual(['b']);
});

it('does not bring back a word that is deleted while the server answers', async () => {
  await phone.words.put(word('a'));
  const { sync } = server.notebook;
  server.notebook.sync = async (...args) => {
    const news = await sync(...args);
    await phone.words.remove('a');
    return news;
  };
  await phone.sync();
  expect(await wordIds(phone)).toEqual([]);
  server.notebook.sync = sync;
  await phone.sync();
  await tablet.sync();
  expect(await wordIds(tablet)).toEqual([]);
});

it('lists an episode everywhere once its files are on the server', async () => {
  const { transcript, audio } = files();
  await phone.episodes.add(episode('e'), transcript, audio);
  await phone.episodes.setPosition('e', 30, 100);
  await phone.sync();
  expect(new Uint8Array(server.uploaded.get('e')!.audio)).toEqual(new Uint8Array([1, 2, 3]));

  await tablet.sync();
  expect(await tablet.episodes.list()).toEqual([
    { ...episode('e'), position: 30, listenedAt: 100, onDevice: false },
  ]);
  expect((await tablet.preferences.load()).lastEpisodeId).toBe('e');
  await tablet.sync();
  expect(server.state.requests.at(-1)).toMatchObject({ added: [], removed: [], positions: [] });
});

it('takes over the place that was listened to last', async () => {
  const { transcript, audio } = files();
  for (const id of ['e', 'f']) await phone.episodes.add(episode(id), transcript, audio);
  await phone.sync();
  await tablet.sync();
  await tablet.episodes.setPosition('e', 50, 300);
  await phone.episodes.setPosition('e', 10, 200);
  await phone.preferences.set('lastEpisodeId', 'f');
  await tablet.sync();
  await phone.sync();
  await tablet.sync();
  for (const one of [phone, tablet]) {
    const found = (await one.episodes.list()).find(({ id }) => id === 'e');
    expect(found).toMatchObject({ position: 50, listenedAt: 300 });
  }
  expect((await phone.preferences.load()).lastEpisodeId).toBe('e');
});

it('removes an episode everywhere, but only the files when asked for this device', async () => {
  const { transcript, audio } = files();
  await phone.episodes.add(episode('e'), transcript, audio);
  await phone.words.put({ ...word('w'), textId: 'e' });
  await phone.sync();
  await tablet.sync();
  await phone.episodes.removeFiles('e');
  await phone.sync();
  expect(server.uploaded.has('e')).toBe(true);
  expect(await tablet.episodes.list()).toHaveLength(1);

  await tablet.episodes.remove('e');
  await tablet.sync();
  await phone.sync();
  expect(server.uploaded.has('e')).toBe(false);
  expect(await phone.episodes.list()).toEqual([]);
  expect(await wordIds(phone)).toEqual(['w']);
});

it('says when the server is full, keeps the episode here, and tries again later', async () => {
  const { transcript, audio } = files();
  await phone.episodes.add(episode('e'), transcript, audio);
  await phone.words.put(word('a'));
  server.state.full = true;
  expect(await phone.sync()).toEqual({ full: true });
  await tablet.sync();
  expect([await wordIds(tablet), await tablet.episodes.list()]).toEqual([['a'], []]);
  expect(await phone.episodes.list()).toMatchObject([{ id: 'e', onDevice: true }]);
  server.state.full = false;
  expect(await phone.sync()).toEqual({ full: false });
  await tablet.sync();
  expect(await tablet.episodes.list()).toHaveLength(1);
});
