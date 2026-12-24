/** One suite, two implementations: SQLite (phones) and IndexedDB (web). */
import { openIndexedDbRepositories } from './indexeddb/repositories';
import { implementations } from './storageForTests';
import {
  DEFAULT_PREFERENCES,
  type Episode,
  type Repositories,
  type SavedSentence,
  type SavedWord,
  type Transcript,
} from './types';

const word = (id: string, createdAt: number): SavedWord => ({
  id, createdAt, word: `die Übung ${id}`, meaning: 'alıştırma, ığşİ', sentence: "It's „ß“; --", textId: 'text',
});

const sentence = (id: string, createdAt: number): SavedSentence => ({
  id, createdAt, text: 'Es geht um „Anschluss“.', from: 'Easy German · 720',
  mark: { textId: 'a', color: 'yellow', start: { part: 1, offset: 0 }, end: { part: 2, offset: 9 } },
});

const episode = (id: string, addedAt: number): Episode => ({
  id, addedAt, title: 'Wie finde ich Anschluss?', podcast: 'Easy German', date: '2026-12-19', seconds: null,
  feed: 'https://feed.example', feedId: `guid ${id}`, position: 0, listenedAt: 0,
  source: 'https://feed.example', license: 'All rights reserved', visibility: 'personal',
});
const transcript: Transcript = {
  sentences: [{ start: 0, end: 1.5, text: 'Schön, oder?' }],
  glossary: { Schön: { word: 'schön', meaning: 'beautiful' } },
};
const audio = new Uint8Array([1, 2, 3]).buffer;

describe.each(implementations)('%s repositories', (_name, createDatabase) => {
  let open: () => Promise<Repositories>;
  let repositories: Repositories;

  beforeEach(async () => {
    open = createDatabase();
    repositories = await open();
  });

  it('starts empty, with default preferences', async () => {
    expect(await repositories.words.list()).toEqual([]);
    expect(await repositories.preferences.load()).toEqual(DEFAULT_PREFERENCES);
  });

  it('returns a word exactly as it was saved', async () => {
    await repositories.words.put(word('a', 1));
    expect(await repositories.words.list()).toStrictEqual([word('a', 1)]);
  });

  it('keeps what the dictionary says, and the notes of the user', async () => {
    const senses = [{ meaning: 'to think', grammar: ['an + accusative'], example: { german: 'Er denkt.', english: 'He thinks.' } }];
    const full = { ...word('a', 1), details: { kind: 'verb', senses }, notes: 'nach + dative', marks: [sentence('s', 1).mark] };
    await repositories.words.put(full);
    expect(await repositories.words.list()).toStrictEqual([full]);
  });

  it('lists the newest first, and as many as asked for', async () => {
    for (const w of [word('b', 2), word('c', 3), word('a', 1), word('d', 3)]) {
      await repositories.words.put(w);
    }
    const ids = (await repositories.words.list()).map((w) => w.id);
    expect(ids).toEqual(['d', 'c', 'b', 'a']);
    expect(await repositories.words.list(2)).toHaveLength(2);
  });

  it('replaces a word that has the same id', async () => {
    await repositories.words.put(word('a', 1));
    await repositories.words.put({ ...word('a', 1), meaning: 'exercise' });
    const list = await repositories.words.list();
    expect(list.map((w) => w.meaning)).toEqual(['exercise']);
  });

  it('puts a deleted word back in its old place', async () => {
    const [a, b, c] = [word('a', 1), word('b', 2), word('c', 3)] as const;
    for (const w of [a, b, c]) await repositories.words.put(w);
    await repositories.words.remove('b');
    expect((await repositories.words.list()).map((w) => w.id)).toEqual(['c', 'a']);
    await repositories.words.put(b);
    expect((await repositories.words.list()).map((w) => w.id)).toEqual(['c', 'b', 'a']);
  });

  it('keeps sentences exactly as they were saved, the newest first', async () => {
    const { sentences } = repositories;
    const noted = { ...sentence('b', 2), notes: 'um + accusative' };
    for (const one of [sentence('a', 1), noted, sentence('c', 2)]) await sentences.put(one);
    expect(await sentences.list()).toStrictEqual([sentence('c', 2), noted, sentence('a', 1)]);
    await sentences.remove('b');
    await sentences.remove('nope');
    expect((await sentences.list()).map(({ id }) => id)).toEqual(['c', 'a']);
  });

  it('ignores deleting a word that is not there', async () => {
    await expect(repositories.words.remove('nope')).resolves.toBeUndefined();
  });

  it('keeps preferences that are set at the same time', async () => {
    await Promise.all([
      repositories.preferences.set('lastReadTextId', 'text'),
      repositories.preferences.set('readerFontSize', 26),
    ]);
    expect(await repositories.preferences.load()).toEqual({
      ...DEFAULT_PREFERENCES,
      lastReadTextId: 'text',
      readerFontSize: 26,
    });
  });

  it('keeps an episode with its transcript, and its audio only when that is added', async () => {
    const { episodes } = repositories;
    await episodes.add(episode('a', 1), transcript);
    expect(await episodes.list()).toEqual([
      { ...episode('a', 1), hasTranscript: true, onDevice: false },
    ]);
    expect(await episodes.transcript('a')).toEqual(transcript);
    expect([await episodes.audio('a'), await episodes.openAudio('a')]).toEqual([null, null]);

    await episodes.addAudio('a', audio);
    expect(await episodes.list()).toMatchObject([{ hasTranscript: true, onDevice: true }]);
    expect(new Uint8Array((await episodes.audio('a'))!)).toEqual(new Uint8Array(audio));
    const opened = await episodes.openAudio('a');
    expect(opened?.uri).toBe('memory:1,2,3');
    opened?.close();

    await episodes.removeAudio('a');
    expect(await episodes.list()).toMatchObject([{ hasTranscript: true, onDevice: false }]);
    expect(await episodes.openAudio('a')).toBeNull();
  });

  it('lists the episode added last first, and remembers where listening stopped', async () => {
    await repositories.episodes.add(episode('a', 1), transcript);
    await repositories.episodes.add(episode('b', 2), transcript);
    await repositories.episodes.setPosition('a', 61.5, 20);
    await repositories.episodes.setPosition('a', 5, 10);
    await repositories.episodes.setPosition('gone', 5, 20);
    const list = await repositories.episodes.list();
    expect(list.map(({ id, position, listenedAt }) => [id, position, listenedAt])).toEqual([
      ['b', 0, 0],
      ['a', 61.5, 20],
    ]);
  });

  it('lists an episode before its transcript arrives', async () => {
    const { episodes } = repositories;
    await episodes.put(episode('a', 1));
    expect(await episodes.list()).toEqual([
      { ...episode('a', 1), hasTranscript: false, onDevice: false },
    ]);
    expect(await episodes.transcript('a')).toBeNull();

    await episodes.setPosition('a', 9, 20);
    await episodes.addTranscript('a', transcript);
    await episodes.put(episode('a', 1));
    expect(await episodes.list()).toMatchObject([
      { position: 9, listenedAt: 20, hasTranscript: true },
    ]);
    expect(await episodes.transcript('a')).toEqual(transcript);
  });

  it('keeps nothing of an episode that was deleted meanwhile', async () => {
    const { episodes } = repositories;
    await episodes.addTranscript('gone', transcript);
    await episodes.addAudio('gone', audio);
    expect(await episodes.list()).toEqual([]);
    expect([await episodes.transcript('gone'), await episodes.audio('gone')]).toEqual([null, null]);
    await episodes.add(episode('a', 1), transcript);
    await Promise.all([episodes.addAudio('a', audio), episodes.remove('a')]);
    expect(await episodes.audio('a')).toBeNull();
  });

  it('removes an episode with its transcript and audio, but not the words and sentences saved from it', async () => {
    await repositories.episodes.add(episode('a', 1), transcript);
    await repositories.episodes.addAudio('a', audio);
    await repositories.words.put({ ...word('w', 1), textId: 'a' });
    await repositories.sentences.put(sentence('s', 1));
    await repositories.episodes.remove('a');
    expect(await repositories.episodes.list()).toEqual([]);
    expect(await repositories.episodes.transcript('a')).toBeNull();
    expect(await repositories.episodes.openAudio('a')).toBeNull();
    expect(await repositories.words.list()).toHaveLength(1);
    expect(await repositories.sentences.list()).toHaveLength(1);
  });

  it('still has everything after closing and reopening the app', async () => {
    await repositories.words.put(word('a', 1));
    await repositories.preferences.set('lastReadTextId', 'text');
    const reopened = await open();
    expect(await reopened.words.list()).toEqual([word('a', 1)]);
    expect((await reopened.preferences.load()).lastReadTextId).toBe('text');
  });
});

it('IndexedDB keeps the words of an old database, but not its Hugging Face token', async () => {
  const old = indexedDB.open('old', 1);
  await new Promise<void>((resolve) => {
    old.onupgradeneeded = () => {
      const words = old.result.createObjectStore('words', { keyPath: 'id' });
      words.createIndex('byAge', ['createdAt', 'id']);
      words.put(word('a', 1));
      const preferences = old.result.createObjectStore('preferences');
      preferences.put('text', 'lastReadTextId');
      preferences.put({ owner: 'someone', token: 'hf_old' }, 'podcastHelper');
    };
    old.onsuccess = () => resolve(old.result.close());
  });
  const repositories = await openIndexedDbRepositories('old');
  expect(await repositories.words.list()).toEqual([word('a', 1)]);
  expect(await repositories.preferences.load()).toEqual({
    ...DEFAULT_PREFERENCES,
    lastReadTextId: 'text',
  });
  expect(await repositories.episodes.list()).toEqual([]);
  expect(await repositories.sentences.list()).toEqual([]);
});
