import {
  DEFAULT_PREFERENCES,
  type Episode,
  type EpisodeRepository,
  type PreferencesRepository,
  type Repositories,
  type SavedWord,
  type Transcript,
  type WordRepository,
} from '../types';

const VERSION = 3;
type StoreName = 'words' | 'preferences' | 'episodes' | 'transcripts' | 'audio';
type OpenStore = (name: StoreName) => IDBObjectStore;

function result<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function open(name: string): Promise<IDBDatabase> {
  const request = indexedDB.open(name, VERSION);
  request.onupgradeneeded = ({ oldVersion }) => {
    const db = request.result;
    if (oldVersion < 1) {
      const words = db.createObjectStore('words', { keyPath: 'id' });
      words.createIndex('byAge', ['createdAt', 'id']);
      db.createObjectStore('preferences');
    }
    if (oldVersion < 2) {
      db.createObjectStore('episodes', { keyPath: 'id' });
      db.createObjectStore('transcripts');
      db.createObjectStore('audio');
    }
    // The Hugging Face token used to be kept here. Now only Heft's server has it.
    if (oldVersion < 3) request.transaction?.objectStore('preferences').delete('podcastHelper');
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
    /** Stores all of the changes or none of them. */
    async write(names: StoreName[], run: (store: OpenStore) => void): Promise<void> {
      const db = await open(name);
      try {
        const transaction = db.transaction(names, 'readwrite');
        const done = committed(transaction);
        run((name) => transaction.objectStore(name));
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
    put: (word) => write(['words'], (store) => store('words').put(word)),
    remove: (id) => write(['words'], (store) => store('words').delete(id)),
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
    set: (key, value) => write(['preferences'], (store) => store('preferences').put(value, key)),
  };
}

function episodeRepository({ read, write }: Stores): EpisodeRepository {
  const everything: StoreName[] = ['episodes', 'transcripts', 'audio'];
  return {
    async list() {
      const episodes = await read('episodes', (store) => result<Episode[]>(store.getAll()));
      return episodes.sort((a, b) => b.addedAt - a.addedAt);
    },
    add: (episode, transcript, audio) =>
      write(everything, (store) => {
        store('episodes').put(episode);
        store('transcripts').put(transcript, episode.id);
        store('audio').put(audio, episode.id);
      }),
    async transcript(id) {
      const found = await read('transcripts', (store) =>
        result<Transcript | undefined>(store.get(id)),
      );
      return found ?? null;
    },
    async openAudio(id) {
      const audio = await read('audio', (store) => result<ArrayBuffer | undefined>(store.get(id)));
      if (!audio) return null;
      const uri = URL.createObjectURL(new Blob([audio], { type: 'audio/mpeg' }));
      return { uri, close: () => URL.revokeObjectURL(uri) };
    },
    setPosition: (id, position) =>
      write(['episodes'], (store) => {
        const request: IDBRequest<Episode | undefined> = store('episodes').get(id);
        request.onsuccess = () => {
          if (request.result) store('episodes').put({ ...request.result, position });
        };
      }),
    remove: (id) => write(everything, (store) => everything.forEach((name) => store(name).delete(id))),
  };
}

export async function openIndexedDbRepositories(name: string): Promise<Repositories> {
  const db = await open(name);
  db.close();
  const all = stores(name);
  return {
    words: wordRepository(all),
    episodes: episodeRepository(all),
    preferences: preferencesRepository(all),
  };
}
