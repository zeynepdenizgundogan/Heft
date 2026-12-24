/** What must not go wrong when the connection breaks, or when two devices did the same thing. */
import 'fake-indexeddb/auto';

import { openIndexedDbRepositories } from '../indexeddb/repositories';
import { ServerError, type Episode, type Repositories, type SavedWord } from '../types';
import { fakeServer } from './fakeServer';
import { createSync } from './sync';

const SESSION = { email: 'owner@example.com', token: 'secret' };
const transcript = { sentences: [{ start: 0, end: 1, text: 'Hallo!' }], glossary: {} };
const audio = new Uint8Array([1, 2, 3]).buffer;

const word = (id: string): SavedWord => ({
  id, word: id, meaning: 'train', sentence: '', textId: 't', createdAt: 1,
});
const episode = (id: string): Episode => ({
  id, addedAt: 1, title: id, podcast: 'Easy German', date: null, seconds: 60, feed: 'https://feed.example',
  feedId: '720', position: 0, listenedAt: 0, source: '', license: '', visibility: 'personal',
});

let count = 0;
let server: ReturnType<typeof fakeServer>;
let phone: Repositories & { sync: () => Promise<unknown> };
let tablet: typeof phone;
const device = async () => {
  const repositories = await openIndexedDbRepositories(`trouble-${count++}`);
  const sync = createSync(repositories, server.notebook);
  return { ...repositories, sync: () => sync(SESSION) };
};
beforeEach(async () => {
  server = fakeServer();
  phone = await device();
  tablet = await device();
});

/** The server does what it was asked, but its answer does not arrive. */
async function loseTheAnswer(run: () => Promise<unknown>) {
  const { sync } = server.notebook;
  server.notebook.sync = async (...args) => {
    await sync(...args);
    throw new ServerError('offline');
  };
  await expect(run()).rejects.toMatchObject({ problem: 'offline' });
  server.notebook.sync = sync;
}

it('a word that is deleted after a lost answer stays deleted', async () => {
  await phone.words.put(word('a'));
  await phone.words.put(word('b'));
  await loseTheAnswer(phone.sync);
  await phone.words.remove('a');
  await phone.sync();
  await tablet.sync();
  for (const { words } of [phone, tablet]) expect(await words.list()).toEqual([word('b')]);
});

it('does not send an episode again after a lost answer', async () => {
  await phone.episodes.add(episode('e'), transcript);
  const { sync } = server.notebook;
  const upload = jest.spyOn(server.notebook, 'upload');
  server.notebook.sync = async (session, changes, signal) => {
    const news = await sync(session, changes, signal);
    if (changes.added.length > 0) throw new ServerError('offline');
    return news;
  };
  await expect(phone.sync()).rejects.toThrow();
  server.notebook.sync = sync;
  await phone.sync();
  expect(upload).toHaveBeenCalledTimes(1);
  expect(await phone.episodes.list()).toMatchObject([{ id: 'e', hasTranscript: true }]);
});

it('a word whose request got lost is sent again', async () => {
  await phone.words.put(word('a'));
  server.state.offline = true;
  await expect(phone.sync()).rejects.toThrow();
  server.state.offline = false;
  await phone.sync();
  await tablet.sync();
  expect(await tablet.words.list()).toEqual([word('a')]);
});

it('keeps the notes of both devices, when the same word was saved twice', async () => {
  await phone.words.put({ ...word('a'), word: 'fragen' });
  await tablet.words.put({ ...word('b'), word: 'fragen', notes: 'nach + dative' });
  await phone.sync();
  await tablet.sync();
  await phone.sync();
  expect((await phone.words.list()).map(({ notes }) => notes)).toContain('nach + dative');
});

it('an episode prepared on two devices keeps its audio and the latest place on both', async () => {
  await phone.episodes.add(episode('phone'), transcript);
  await phone.episodes.setPosition('phone', 10, 100);
  await tablet.episodes.add(episode('tablet'), transcript);
  await tablet.episodes.addAudio('tablet', audio);
  await tablet.episodes.setPosition('tablet', 900, 200);
  await tablet.preferences.set('lastEpisodeId', 'tablet');
  await phone.sync();
  const upload = jest.spyOn(server.notebook, 'upload');
  await tablet.sync();
  expect(upload).not.toHaveBeenCalled();
  await tablet.sync();
  await phone.sync();
  const found = { id: 'phone', position: 900, hasTranscript: true };
  expect(await phone.episodes.list()).toMatchObject([{ ...found, onDevice: false }]);
  expect(await tablet.episodes.list()).toMatchObject([{ ...found, onDevice: true }]);
  expect((await tablet.preferences.load()).lastEpisodeId).toBe('phone');
});

it('the same when both send it at the same moment', async () => {
  await tablet.episodes.add(episode('tablet'), transcript);
  await phone.episodes.add(episode('phone'), transcript);
  const { upload } = server.notebook;
  server.notebook.upload = async (...args) => {
    server.notebook.upload = upload;
    await phone.sync();
    await upload(...args);
  };
  await tablet.sync();
  expect(await tablet.episodes.list()).toMatchObject([{ id: 'phone', hasTranscript: true }]);
  expect(await tablet.episodes.transcript('phone')).toEqual(transcript);
});

it('removes a deleted episode that was listed just before Heft was closed', async () => {
  await phone.episodes.add(episode('e'), transcript);
  await phone.sync();
  await tablet.episodes.put(episode('e'));
  await phone.episodes.remove('e');
  await phone.sync();
  await tablet.sync();
  expect(await tablet.episodes.list()).toEqual([]);
});

it('sends its own episode even when a transcript of another one does not come', async () => {
  await phone.episodes.add(episode('other'), transcript);
  await phone.sync();
  await tablet.episodes.add({ ...episode('own'), feedId: 'own' }, transcript);
  server.notebook.transcript = () => Promise.reject(new ServerError('other'));
  await expect(tablet.sync()).rejects.toMatchObject({ problem: 'other' });
  expect(server.uploaded.has('own')).toBe(true);
});
