import {
  DEFAULT_PREFERENCES,
  type PreferencesRepository,
  type Repositories,
  type SavedWord,
  type WordRepository,
} from '../types';

const VERSION = 1;
type StoreName = 'words' | 'preferences';

function result<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function open(name: string): Promise<IDBDatabase> {
  const request = indexedDB.open(name, VERSION);
  request.onupgradeneeded = () => {
    const words = request.result.createObjectStore('words', { keyPath: 'id' });
    words.createIndex('byAge', ['createdAt', 'id']);
    request.result.createObjectStore('preferences');
  };
  return result(request);
}

/** Resolves once the change is stored, not merely requested. */
function committed(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
  });
}

/**
 * Opens a connection for each operation. Safari can drop a long-lived
 * connection while the page is in the background.
 */
function stores(name: string) {
  return {
    async read<T>(store: StoreName, run: (store: IDBObjectStore) => Promise<T>): Promise<T> {
      const db = await open(name);
      try {
        return await run(db.transaction(store).objectStore(store));
      } finally {
        db.close();
      }
    },
    async write(store: StoreName, run: (store: IDBObjectStore) => void): Promise<void> {
      const db = await open(name);
      try {
        const transaction = db.transaction(store, 'readwrite');
        const done = committed(transaction);
        run(transaction.objectStore(store));
        await done;
      } finally {
        db.close();
      }
    },
  };
}

type Stores = ReturnType<typeof stores>;

function wordRepository({ read, write }: Stores): WordRepository {
  return {
    async list(limit) {
      const oldestFirst = await read('words', (store) =>
        result<SavedWord[]>(store.index('byAge').getAll()),
      );
      return oldestFirst.reverse().slice(0, limit);
    },
    put: (word) => write('words', (store) => store.put(word)),
    remove: (id) => write('words', (store) => store.delete(id)),
  };
}

function preferencesRepository({ read, write }: Stores): PreferencesRepository {
  return {
    async load() {
      const [keys, values] = await read('preferences', (store) =>
        Promise.all([result(store.getAllKeys()), result<unknown[]>(store.getAll())]),
      );
      const stored = Object.fromEntries(keys.map((key, index) => [key, values[index]]));
      return { ...DEFAULT_PREFERENCES, ...stored };
    },
    set: (key, value) => write('preferences', (store) => store.put(value, key)),
  };
}

export async function openIndexedDbRepositories(name: string): Promise<Repositories> {
  const db = await open(name);
  db.close();
  return { words: wordRepository(stores(name)), preferences: preferencesRepository(stores(name)) };
}
