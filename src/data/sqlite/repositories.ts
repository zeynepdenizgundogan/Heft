import {
  DEFAULT_PREFERENCES,
  type PreferencesRepository,
  type Repositories,
  type SavedWord,
  type WordRepository,
} from '../types';

/** The part of expo-sqlite's database that we use. Tests pass Node's SQLite instead. */
export interface SqlDatabase {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params: (string | number)[]): Promise<unknown>;
  getAllAsync<T>(sql: string, params: (string | number)[]): Promise<T[]>;
}

/** Entry n upgrades the database from version n to n + 1. Never edit an entry that has shipped. */
const MIGRATIONS = [
  `CREATE TABLE words (
     id TEXT PRIMARY KEY NOT NULL,
     word TEXT NOT NULL,
     meaning TEXT NOT NULL,
     sentence TEXT NOT NULL,
     textId TEXT NOT NULL,
     createdAt INTEGER NOT NULL
   );
   CREATE INDEX words_by_age ON words (createdAt, id);
   CREATE TABLE preferences (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);`,
];

async function migrate(db: SqlDatabase): Promise<void> {
  const [row] = await db.getAllAsync<{ user_version: number }>('PRAGMA user_version', []);
  const current = row?.user_version ?? 0;
  for (const [index, sql] of MIGRATIONS.entries()) {
    if (index < current) continue;
    try {
      await db.execAsync(`BEGIN; ${sql} PRAGMA user_version = ${index + 1}; COMMIT;`);
    } catch (error) {
      // Leaves the connection clean, so "Try again" can work.
      await db.execAsync('ROLLBACK;').catch(() => undefined);
      throw error;
    }
  }
}

function wordRepository(db: SqlDatabase): WordRepository {
  return {
    list: (limit = -1) =>
      db.getAllAsync<SavedWord>('SELECT * FROM words ORDER BY createdAt DESC, id DESC LIMIT ?', [
        limit,
      ]),
    async put(word) {
      await db.runAsync(
        `INSERT OR REPLACE INTO words (id, word, meaning, sentence, textId, createdAt)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [word.id, word.word, word.meaning, word.sentence, word.textId, word.createdAt],
      );
    },
    async remove(id) {
      await db.runAsync('DELETE FROM words WHERE id = ?', [id]);
    },
  };
}

function preferencesRepository(db: SqlDatabase): PreferencesRepository {
  return {
    async load() {
      const rows = await db.getAllAsync<{ key: string; value: string }>(
        'SELECT key, value FROM preferences',
        [],
      );
      const stored = Object.fromEntries(rows.map((row) => [row.key, JSON.parse(row.value)]));
      return { ...DEFAULT_PREFERENCES, ...stored };
    },
    async set(key, value) {
      await db.runAsync('INSERT OR REPLACE INTO preferences (key, value) VALUES (?, ?)', [
        key,
        JSON.stringify(value),
      ]);
    },
  };
}

export async function openSqliteRepositories(db: SqlDatabase): Promise<Repositories> {
  await migrate(db);
  return { words: wordRepository(db), preferences: preferencesRepository(db) };
}
