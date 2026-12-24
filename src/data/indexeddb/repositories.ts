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

export function result<T>(request: IDBRequest<T>): Promise<T> {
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
export function committed(transaction: IDBTransaction): Promise<void> {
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
    async read<T>(names: StoreName[], run: (store: OpenStore) => Promise<T>): Promise<T> {
      const db = await open(name);
      try {
        const transaction = db.transaction(names);
        return await run((name) => transaction.objectStore(name));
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
      const oldestFirst = await read(['words'], (store) =>
        result<SavedWord[]>(store('words').index('byAge').getAll()),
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
      const [keys, values] = await read(['preferences'], (store) =>
        Promise.all([
          result(store('preferences').getAllKeys()),
          result<unknown[]>(store('preferences').getAll()),
        ]),
      );
      const stored = Object.fromEntries(keys.map((key, index) => [key, values[index]]));
      return { ...DEFAULT_PREFERENCES, ...stored };
    },
    set: (key, value) => write(['preferences'], (store) => store('preferences').put(value, key)),
  };
}

/** Episodes from before Heft remembered this count as listened to on the day they were prepared. */
const listenedAt = ({ listenedAt, position, addedAt }: Partial<Episode>) =>
  listenedAt ?? (position ? (addedAt ?? 0) : 0);

function episodeRepository({ read, write }: Stores): EpisodeRepository {
  const everything: StoreName[] = ['episodes', 'transcripts', 'audio'];
  /** Leaves nothing behind for an episode that was deleted meanwhile. */
  const addFile = (name: 'transcripts' | 'audio', id: string, file: Transcript | ArrayBuffer) =>
    write(['episodes', name], (store) => {
      const request = store('episodes').getKey(id);
      request.onsuccess = () => {
        if (request.result !== undefined) store(name).put(file, id);
      };
    });
  const audio = async (id: string) =>
    (await read(['audio'], (store) =>
      result<ArrayBuffer | undefined>(store('audio').get(id)),
    )) ?? null;
  return {
    async list() {
      const [episodes, withTranscript, withAudio] = await read(everything, (store) =>
        Promise.all([
          result<Episode[]>(store('episodes').getAll()),
          result(store('transcripts').getAllKeys()),
          result(store('audio').getAllKeys()),
        ]),
      );
      return episodes
        .map((episode) => ({
          ...episode,
          listenedAt: listenedAt(episode),
          hasTranscript: withTranscript.includes(episode.id),
          onDevice: withAudio.includes(episode.id),
        }))
        .sort((a, b) => b.addedAt - a.addedAt);
    },
    put: (episode) =>
      write(['episodes'], (store) => {
        const request = store('episodes').getKey(episode.id);
        request.onsuccess = () => {
          if (request.result === undefined) store('episodes').put(episode);
        };
      }),
    add: (episode, transcript) =>
      write(['episodes', 'transcripts'], (store) => {
        store('episodes').put(episode);
        store('transcripts').put(transcript, episode.id);
      }),
    addTranscript: (id, transcript) => addFile('transcripts', id, transcript),
    addAudio: (id, audio) => addFile('audio', id, audio),
    async transcript(id) {
      const found = await read(['transcripts'], (store) =>
        result<Transcript | undefined>(store('transcripts').get(id)),
      );
      return found ?? null;
    },
    audio,
    async openAudio(id) {
      const file = await audio(id);
      if (!file) return null;
      const uri = URL.createObjectURL(new Blob([file], { type: 'audio/mpeg' }));
      return { uri, close: () => URL.revokeObjectURL(uri) };
    },
    setPosition: (id, position, at) =>
      write(['episodes'], (store) => {
        const request: IDBRequest<Episode | undefined> = store('episodes').get(id);
        request.onsuccess = () => {
          const episode = request.result;
          if (!episode || at <= listenedAt(episode)) return;
          store('episodes').put({ ...episode, position, listenedAt: at });
        };
      }),
    removeAudio: (id) => write(['audio'], (store) => store('audio').delete(id)),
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
