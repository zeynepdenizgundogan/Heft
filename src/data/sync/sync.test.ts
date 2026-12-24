/** Two devices with real storage, and a stand-in for the server. */
import 'fake-indexeddb/auto';

import { openIndexedDbRepositories } from '../indexeddb/repositories';
import type { Episode, Repositories, SavedSentence, SavedWord, SharedNotebook, Transcript } from '../types';
import { ServerError } from '../types';
import { fakeServer } from './fakeServer';
import { createSync, type Sync } from './sync';

const SESSION = { email: 'owner@example.com', token: 'secret' };

const word = (id: string, text = id): SavedWord => ({
  id, word: text, meaning: 'train', sentence: 'Der Zug war voll.', textId: 't', createdAt: 1,
});
const sentence = (id: string): SavedSentence => ({
  id, text: 'Der Zug war voll.', from: 'Das rote Heft', createdAt: 1,
  mark: { textId: 't', color: 'yellow', start: { part: 0, offset: 0 }, end: { part: 0, offset: 17 } },
});
const episode = (id: string, addedAt = 1): Episode => ({
  id, addedAt, title: id, podcast: 'Easy German', date: null, seconds: 60, feed: 'https://feed.example',
  feedId: id, position: 0, listenedAt: 0, source: '', license: '', visibility: 'personal',
});
const transcript: Transcript = {
  sentences: [{ start: 0, end: 1, text: 'Hallo!' }],
  glossary: {},
};
const audio = new Uint8Array([1, 2, 3]).buffer;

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

it('brings a sentence to the other device, and removes it from both', async () => {
  await phone.sentences.put(sentence('a'));
  await phone.sync();
  await tablet.sync();
  expect(await tablet.sentences.list()).toEqual([sentence('a')]);
  await tablet.sentences.remove('a');
  await tablet.sync();
  await phone.sync();
  expect(await phone.sentences.list()).toEqual([]);
});

it('gets the sentences that came while this device still had a Heft without them', async () => {
  await phone.words.put(word('w'));
  await phone.sync();
  await tablet.sync();
  await phone.sentences.put(sentence('a'));
  await phone.sync();
  // What an older Heft did: it took notice of the newest revision, without the sentence.
  const { kinds: _, ...synced } = (await tablet.preferences.load()).synced!;
  await tablet.preferences.set('synced', { ...synced, revision: server.state.revision });
  await tablet.sync();
  expect(await tablet.sentences.list()).toEqual([sentence('a')]);
  expect(await wordIds(tablet)).toEqual(['w']);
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

it('brings an episode with its transcript to the other device, but not its audio', async () => {
  await phone.episodes.add(episode('e'), transcript);
  await phone.episodes.addAudio('e', audio);
  await phone.episodes.setPosition('e', 30, 100);
  await phone.sync();
  expect(server.uploaded.get('e')).toEqual(transcript);

  await tablet.sync();
  expect(await tablet.episodes.list()).toEqual([
    { ...episode('e'), position: 30, listenedAt: 100, hasTranscript: true, onDevice: false },
  ]);
  expect(await tablet.episodes.transcript('e')).toEqual(transcript);
  expect(tablet.onNews).toHaveBeenCalled();
  expect((await tablet.preferences.load()).lastEpisodeId).toBe('e');
  const [sent] = server.state.requests.flatMap(({ added }) => added);
  expect(sent?.value).toEqual(episode('e'));
  await tablet.sync();
  expect(server.state.requests.at(-1)).toMatchObject({ added: [], removed: [], positions: [] });
});

it('brings a transcript later when that did not work the first time', async () => {
  for (const id of ['lost', 'e']) {
    await phone.episodes.add(episode(id), transcript);
    await phone.sync();
  }
  server.uploaded.delete('lost');
  const { transcript: get } = server.notebook;
  server.notebook.transcript = () => Promise.reject(new ServerError('offline'));
  await expect(tablet.sync()).rejects.toMatchObject({ problem: 'offline' });
  server.notebook.transcript = get;
  await tablet.sync();
  expect(await tablet.episodes.transcript('e')).toEqual(transcript);
  expect(await tablet.episodes.transcript('lost')).toBeNull();
});

it('takes over the place that was listened to last', async () => {
  for (const id of ['e', 'f']) await phone.episodes.add(episode(id), transcript);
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

it('removes an episode everywhere, but only the audio when that is asked for', async () => {
  await phone.episodes.add(episode('e'), transcript);
  await phone.words.put({ ...word('w'), textId: 'e' });
  await phone.sync();
  await tablet.sync();
  await phone.episodes.removeAudio('e');
  await phone.sync();
  expect(server.uploaded.has('e')).toBe(true);
  expect(await phone.episodes.transcript('e')).toEqual(transcript);
  expect(await tablet.episodes.list()).toHaveLength(1);

  await tablet.episodes.remove('e');
  await tablet.sync();
  await phone.sync();
  expect(server.uploaded.has('e')).toBe(false);
  expect(await phone.episodes.list()).toEqual([]);
  expect(await wordIds(phone)).toEqual(['w']);
});

it('says when the server is full, keeps the episode here, and tries again later', async () => {
  await phone.episodes.add(episode('e'), transcript);
  await phone.words.put(word('a'));
  server.state.full = true;
  expect(await phone.sync()).toEqual({ full: true });
  await tablet.sync();
  expect([await wordIds(tablet), await tablet.episodes.list()]).toEqual([['a'], []]);
  expect(await phone.episodes.list()).toMatchObject([{ id: 'e', hasTranscript: true }]);
  server.state.full = false;
  expect(await phone.sync()).toEqual({ full: false });
  await tablet.sync();
  expect(await tablet.episodes.list()).toHaveLength(1);
});
