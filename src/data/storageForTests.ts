/** Both kinds of storage, in memory. */
import 'fake-indexeddb/auto';
import { DatabaseSync } from 'node:sqlite';

import { openIndexedDbRepositories } from './indexeddb/repositories';
import { openSqliteRepositories, type AudioFiles, type SqlDatabase } from './sqlite/repositories';
import type { Repositories } from './types';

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
    async write(id, audio) {
      // A large file takes a while.
      await new Promise((resolve) => setTimeout(resolve));
      files.set(id, audio);
    },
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
export const implementations: [string, () => () => Promise<Repositories>][] = [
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
