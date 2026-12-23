/** One suite, two implementations: SQLite (phones) and IndexedDB (web). */
import 'fake-indexeddb/auto';
import { DatabaseSync } from 'node:sqlite';

import { openIndexedDbRepositories } from './indexeddb/repositories';
import { openSqliteRepositories, type AudioFiles, type SqlDatabase } from './sqlite/repositories';
import {
  DEFAULT_PREFERENCES,
  type Episode,
  type Repositories,
  type SavedWord,
  type Transcript,
} from './types';

function nodeSqlite(db: DatabaseSync): SqlDatabase {
  return {
    execAsync: async (sql) => db.exec(sql),
    runAsync: async (sql, params) => db.prepare(sql).run(...params),
    getAllAsync: async <T>(sql: string, params: (string | number)[]) =>
      db.prepare(sql).all(...params) as T[],
  };
}

/** Files in memory. A file's address is its content, so tests can read it back. */
function memoryFiles(): AudioFiles {
  const files = new Map<string, ArrayBuffer>();
  return {
    write: async (id, audio) => void files.set(id, audio),
    read: async (id) => files.get(id) ?? null,
    uri: (id) => (files.has(id) ? address(files.get(id)!) : null),
    remove: async (id) => void files.delete(id),
  };
}
const address = (audio: ArrayBuffer) => `memory:${new Uint8Array(audio).join()}`;

const revoked: string[] = [];
beforeAll(() => {
  // Node's own object URLs can't be read back.
  URL.createObjectURL = (blob) => address((blob as unknown as { parts: ArrayBuffer[] }).parts[0]!);
  URL.revokeObjectURL = (uri) => void revoked.push(uri);
  globalThis.Blob = class {
    constructor(readonly parts: ArrayBuffer[]) {}
  } as unknown as typeof Blob;
});

let databaseCount = 0;
/** Each call returns a function that opens the same, initially empty database. */
const implementations: [string, () => () => Promise<Repositories>][] = [
  [
    'SQLite',
    () => {
      const db = nodeSqlite(new DatabaseSync(':memory:'));
      const files = memoryFiles();
      return () => openSqliteRepositories(db, files);
    },
  ],
  [
    'IndexedDB',
    () => {
      const name = `test-${databaseCount++}`;
      return () => openIndexedDbRepositories(name);
    },
  ],
];

const word = (id: string, createdAt: number): SavedWord => ({
  id, createdAt, word: `die Übung ${id}`, meaning: 'alıştırma, ığşİ', sentence: "It's „ß“; --", textId: 'text',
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
    expect(await repositories.words.list()).toEqual([word('a', 1)]);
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

  it('keeps an episode with its transcript and audio', async () => {
    await repositories.episodes.add(episode('a', 1), transcript, audio);
    expect(await repositories.episodes.list()).toEqual([{ ...episode('a', 1), onDevice: true }]);
    expect(new Uint8Array((await repositories.episodes.audio('a'))!)).toEqual(new Uint8Array(audio));
    expect(await repositories.episodes.transcript('a')).toEqual(transcript);
    const opened = await repositories.episodes.openAudio('a');
    expect(opened?.uri).toBe('memory:1,2,3');
    opened?.close();
  });

  it('lists the episode added last first, and remembers where listening stopped', async () => {
    await repositories.episodes.add(episode('a', 1), transcript, audio);
    await repositories.episodes.add(episode('b', 2), transcript, audio);
    await repositories.episodes.setPosition('a', 61.5, 20);
    await repositories.episodes.setPosition('a', 5, 10);
    await repositories.episodes.setPosition('gone', 5, 20);
    const list = await repositories.episodes.list();
    expect(list.map(({ id, position, listenedAt }) => [id, position, listenedAt])).toEqual([
      ['b', 0, 0],
      ['a', 61.5, 20],
    ]);
  });

  it('lists an episode without its files, before they arrive and after they are removed', async () => {
    const { episodes } = repositories;
    const away = [{ ...episode('a', 1), onDevice: false }];
    await episodes.put(episode('a', 1));
    expect(await episodes.list()).toEqual(away);
    expect([await episodes.transcript('a'), await episodes.audio('a')]).toEqual([null, null]);

    await episodes.setPosition('a', 9, 20);
    await episodes.addFiles('a', transcript, audio);
    expect(await episodes.list()).toMatchObject([{ position: 9, listenedAt: 20, onDevice: true }]);
    await episodes.addFiles('gone', transcript, audio);
    expect(await episodes.list()).toHaveLength(1);
    await episodes.put(episode('a', 1));
    expect(await episodes.transcript('a')).toEqual(transcript);
    await episodes.removeFiles('a');
    expect(await episodes.list()).toMatchObject([{ id: 'a', onDevice: false }]);
    expect([await episodes.transcript('a'), await episodes.openAudio('a')]).toEqual([null, null]);
  });

  it('removes an episode with its transcript and audio, but not the words saved from it', async () => {
    await repositories.episodes.add(episode('a', 1), transcript, audio);
    await repositories.words.put({ ...word('w', 1), textId: 'a' });
    await repositories.episodes.remove('a');
    expect(await repositories.episodes.list()).toEqual([]);
    expect(await repositories.episodes.transcript('a')).toBeNull();
    expect(await repositories.episodes.openAudio('a')).toBeNull();
    expect(await repositories.words.list()).toHaveLength(1);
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
});
