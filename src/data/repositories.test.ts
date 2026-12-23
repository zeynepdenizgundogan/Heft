/** One suite, two implementations: SQLite (phones) and IndexedDB (web). */
import 'fake-indexeddb/auto';
import { DatabaseSync } from 'node:sqlite';

import { openIndexedDbRepositories } from './indexeddb/repositories';
import { openSqliteRepositories, type SqlDatabase } from './sqlite/repositories';
import { DEFAULT_PREFERENCES, type Repositories, type SavedWord } from './types';

function nodeSqlite(db: DatabaseSync): SqlDatabase {
  return {
    execAsync: async (sql) => db.exec(sql),
    runAsync: async (sql, params) => db.prepare(sql).run(...params),
    getAllAsync: async <T>(sql: string, params: (string | number)[]) =>
      db.prepare(sql).all(...params) as T[],
  };
}

let databaseCount = 0;
/** Each call returns a function that opens the same, initially empty database. */
const implementations: [string, () => () => Promise<Repositories>][] = [
  [
    'SQLite',
    () => {
      const db = nodeSqlite(new DatabaseSync(':memory:'));
      return () => openSqliteRepositories(db);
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
      lastReadTextId: 'text',
      readerFontSize: 26,
    });
  });

  it('still has everything after closing and reopening the app', async () => {
    await repositories.words.put(word('a', 1));
    await repositories.preferences.set('lastReadTextId', 'text');
    const reopened = await open();
    expect(await reopened.words.list()).toEqual([word('a', 1)]);
    expect((await reopened.preferences.load()).lastReadTextId).toBe('text');
  });
});
