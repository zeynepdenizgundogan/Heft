import {
  DEFAULT_PREFERENCES,
  type Episode,
  type EpisodeRepository,
  type PreferencesRepository,
  type Repositories,
  type SavedWord,
  type WordRepository,
} from '../types';
import { sentenceRepository } from './sentences';

/** The part of expo-sqlite's database that we use. Tests pass Node's SQLite instead. */
export interface SqlDatabase {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params: (string | number | null)[]): Promise<unknown>;
  getAllAsync<T>(sql: string, params: (string | number)[]): Promise<T[]>;
}

/** The audio files of the episodes. They are too large for the database. */
export interface AudioFiles {
  write(id: string, audio: ArrayBuffer): Promise<void>;
  read(id: string): Promise<ArrayBuffer | null>;
  uri(id: string): string | null;
  remove(id: string): Promise<void>;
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
  `CREATE TABLE episodes (
     id TEXT PRIMARY KEY NOT NULL,
     addedAt INTEGER NOT NULL,
     position REAL NOT NULL,
     details TEXT NOT NULL,
     transcript TEXT NOT NULL
   );`,
  // The Hugging Face token used to be kept here. Now only Heft's server has it.
  `DELETE FROM preferences WHERE key = 'podcastHelper';`,
  `ALTER TABLE episodes ADD COLUMN listenedAt INTEGER NOT NULL DEFAULT 0;
   UPDATE episodes SET listenedAt = addedAt WHERE position > 0;`,
  `ALTER TABLE words ADD COLUMN details TEXT;
   ALTER TABLE words ADD COLUMN notes TEXT;`,
  `ALTER TABLE words ADD COLUMN marks TEXT;
   CREATE TABLE sentences (id TEXT PRIMARY KEY NOT NULL, createdAt INTEGER NOT NULL, content TEXT NOT NULL);`,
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

type Optional = 'details' | 'notes' | 'marks';

function wordRepository(db: SqlDatabase): WordRepository {
  return {
    async list(limit = -1) {
      const rows = await db.getAllAsync<
        Omit<SavedWord, Optional> & Record<Optional, string | null>
      >('SELECT * FROM words ORDER BY createdAt DESC, id DESC LIMIT ?', [limit]);
      return rows.map(({ details, notes, marks, ...word }) => ({
        ...word,
        ...(details && { details: JSON.parse(details) }),
        ...(notes && { notes }),
        ...(marks && { marks: JSON.parse(marks) }),
      }));
    },
    async put(word) {
      await db.runAsync(
        `INSERT OR REPLACE INTO words (id, word, meaning, sentence, textId, createdAt, details, notes, marks)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          word.id, word.word, word.meaning, word.sentence, word.textId, word.createdAt,
          word.details ? JSON.stringify(word.details) : null, word.notes ?? null,
          word.marks ? JSON.stringify(word.marks) : null,
        ],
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

function episodeRepository(db: SqlDatabase, files: AudioFiles): EpisodeRepository {
  const insert = async (how: string, episode: Episode, transcript: string) => {
    const { id, addedAt, position, listenedAt } = episode;
    await db.runAsync(
      `${how} INTO episodes (id, addedAt, position, listenedAt, details, transcript)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, addedAt, position, listenedAt, JSON.stringify(episode), transcript],
    );
  };
  return {
    async list() {
      const rows = await db.getAllAsync<
        Pick<Episode, 'position' | 'listenedAt'> & { details: string; hasTranscript: 0 | 1 }
      >(
        `SELECT details, position, listenedAt, transcript <> '' AS hasTranscript
         FROM episodes ORDER BY addedAt DESC`,
        [],
      );
      return rows.map(({ details, hasTranscript, ...place }) => {
        const episode: Episode = JSON.parse(details);
        return {
          ...episode,
          ...place,
          hasTranscript: hasTranscript === 1,
          onDevice: files.uri(episode.id) !== null,
        };
      });
    },
    // An empty transcript is one that has not arrived yet.
    put: (episode) => insert('INSERT OR IGNORE', episode, ''),
    add: (episode, transcript) =>
      insert('INSERT OR REPLACE', episode, JSON.stringify(transcript)),
    async addAudio(id, audio) {
      await files.write(id, audio);
      const listed = await db.getAllAsync('SELECT id FROM episodes WHERE id = ?', [id]);
      if (listed.length === 0) await files.remove(id);
    },
    async addTranscript(id, transcript) {
      await db.runAsync('UPDATE episodes SET transcript = ? WHERE id = ?', [
        JSON.stringify(transcript),
        id,
      ]);
    },
    async transcript(id) {
      const [row] = await db.getAllAsync<{ transcript: string }>(
        'SELECT transcript FROM episodes WHERE id = ?',
        [id],
      );
      return row?.transcript ? JSON.parse(row.transcript) : null;
    },
    audio: (id) => files.read(id),
    async openAudio(id) {
      const uri = files.uri(id);
      return uri === null ? null : { uri, close: () => undefined };
    },
    async setPosition(id, position, at) {
      await db.runAsync(
        'UPDATE episodes SET position = ?, listenedAt = ? WHERE id = ? AND listenedAt < ?',
        [position, at, id, at],
      );
    },
    removeAudio: (id) => files.remove(id),
    async remove(id) {
      await db.runAsync('DELETE FROM episodes WHERE id = ?', [id]);
      await files.remove(id);
    },
  };
}

export async function openSqliteRepositories(
  db: SqlDatabase,
  files: AudioFiles,
): Promise<Repositories> {
  await migrate(db);
  return {
    words: wordRepository(db),
    sentences: sentenceRepository(db),
    episodes: episodeRepository(db, files),
    preferences: preferencesRepository(db),
  };
}
