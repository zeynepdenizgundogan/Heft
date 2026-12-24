/** Helpers for component tests: a whole app with storage that lives in memory. */
import { renderRouter } from 'expo-router/testing-library';
import { Stack } from 'expo-router';

import { bundledContent } from '@content';
import {
  DataProvider,
  DEFAULT_PREFERENCES,
  ServerError,
  type Account,
  type AppData,
  type Bookshelf,
  type Dictionary,
  type Episode,
  type PodcastAudio,
  type PodcastHelper,
  type Preferences,
  type Repositories,
  type SavedSentence,
  type SavedWord,
  type Session,
  type SharedNotebook,
  type Transcript,
} from '@/data';
import { booksForTests, type BookForTests } from '@/data/books/booksForTests';
import { announceChanges, createAnnouncer } from '@/data/sync/announce';
import type { Sync } from '@/data/sync/sync';

import { AccountGate } from '@/features/account';
import { SyncProvider } from '@/features/sync';

import BookRoute from './app/book/[bookId]';
import LibraryRoute from './app/(tabs)/library';
import TodayRoute from './app/(tabs)/index';
import NotebookRoute from './app/(tabs)/notebook';
import ListenRoute from './app/listen/[episodeId]';
import EpisodesRoute from './app/podcasts/episodes';
import PodcastsRoute from './app/podcasts';
import ReaderRoute from './app/reader/[textId]';

interface InitialData {
  words?: SavedWord[];
  sentences?: SavedSentence[];
  library?: AppData['library'];
  /** Without a transcript, only Heft's server has it. `onDevice` is about the audio. */
  episodes?: { episode: Episode; transcript: Transcript | null; onDevice?: boolean }[];
  /** Without them it is a phone, where Heft has no books. */
  books?: BookForTests[];
  bookshelf?: Partial<Bookshelf>;
  preferences?: Partial<Preferences>;
  podcastHelper?: Partial<PodcastHelper>;
  podcastAudio?: Partial<PodcastAudio>;
  /** What the dictionary on the server knows. Without it there is no internet. */
  dictionary?: Dictionary;
  /** Who is logged in when the app opens. Null shows the log-in page. */
  session?: Session | null;
  account?: Partial<Account>;
  notebook?: Partial<SharedNotebook>;
  sync?: Sync;
}

export const OWNER: Session = { email: 'owner@example.com', token: 'secret' };

const unexpected = () => Promise.reject(new Error('This test did not expect to use the network.'));

export function memoryData(initial: InitialData = {}) {
  let words = initial.words ?? [];
  let sentences = initial.sentences ?? [];
  let episodes = initial.episodes ?? [];
  const change = (id: string, part: Partial<(typeof episodes)[number]>) => {
    episodes = episodes.map((entry) => (entry.episode.id === id ? { ...entry, ...part } : entry));
  };
  let preferences: Preferences = { ...DEFAULT_PREFERENCES, ...initial.preferences };
  let session = initial.session === undefined ? OWNER : initial.session;
  const repositories: Repositories = {
    words: {
      list: async (limit) =>
        [...words].sort((a, b) => b.createdAt - a.createdAt).slice(0, limit),
      put: async (word) => {
        words = [...words.filter((other) => other.id !== word.id), word];
      },
      remove: async (id) => {
        words = words.filter((word) => word.id !== id);
      },
    },
    sentences: {
      list: async () => [...sentences].sort((a, b) => b.createdAt - a.createdAt),
      put: async (sentence) => {
        sentences = [...sentences.filter(({ id }) => id !== sentence.id), sentence];
      },
      remove: async (id) => {
        sentences = sentences.filter((sentence) => sentence.id !== id);
      },
    },
    episodes: {
      list: async () =>
        episodes
          .map(({ episode, transcript, onDevice = false }) => ({
            ...episode,
            hasTranscript: transcript !== null,
            onDevice,
          }))
          .sort((a, b) => b.addedAt - a.addedAt),
      put: async (episode) => {
        episodes = [...episodes, { episode, transcript: null }];
      },
      add: async (episode, transcript) => {
        episodes = [...episodes.filter((one) => one.episode.id !== episode.id), { episode, transcript }];
      },
      addTranscript: async (id, transcript) => change(id, { transcript }),
      addAudio: async (id) => change(id, { onDevice: true }),
      audio: async () => new ArrayBuffer(1),
      transcript: async (id) =>
        episodes.find(({ episode }) => episode.id === id)?.transcript ?? null,
      openAudio: async (id) =>
        episodes.some(({ episode, onDevice }) => episode.id === id && onDevice)
          ? { uri: `memory:${id}`, close: () => undefined }
          : null,
      setPosition: async (id, position, listenedAt) => {
        episodes = episodes.map((entry) =>
          entry.episode.id === id
            ? { ...entry, episode: { ...entry.episode, position, listenedAt } }
            : entry,
        );
      },
      removeAudio: async (id) => change(id, { onDevice: false }),
      remove: async (id) => {
        episodes = episodes.filter(({ episode }) => episode.id !== id);
      },
    },
    preferences: {
      load: async () => preferences,
      set: async (key, value) => {
        preferences = { ...preferences, [key]: value };
      },
    },
  };
  const { books, bookshelf } = booksForTests(initial.books ?? [], initial.bookshelf);
  const announcer = createAnnouncer();
  const data: AppData = {
    ...announceChanges(repositories, announcer),
    announcer,
    library: initial.library ?? bundledContent,
    books: initial.books ? books : null,
    bookshelf,
    sync: initial.sync ?? (async () => ({ full: false })),
    notebook: {
      sync: unexpected,
      upload: unexpected,
      transcript: unexpected,
      ...initial.notebook,
    },
    account: {
      signUp: unexpected,
      logIn: unexpected,
      logOut: unexpected,
      ...initial.account,
    },
    sessions: {
      load: async () => session,
      keep: async (next) => {
        session = next;
      },
      forget: async ({ token }) => {
        if (session?.token === token) session = null;
      },
    },
    podcastHelper: {
      find: unexpected,
      episodes: unexpected,
      fetchAudio: unexpected,
      transcript: unexpected,
      ...initial.podcastHelper,
    },
    dictionary: {
      async lookUp(_session, asked) {
        if (!initial.dictionary) throw new ServerError('offline');
        return Object.fromEntries(Object.entries(initial.dictionary).filter(([word]) => asked.includes(word)));
      },
    },
    podcastAudio: { link: unexpected, download: unexpected, ...initial.podcastAudio },
  };
  return data;
}

export function renderApp(data: AppData, initialUrl: string) {
  return renderRouter(
    {
      _layout: () => (
        <DataProvider data={data}>
          <AccountGate>
            <SyncProvider>
              <Stack screenOptions={{ headerShown: false }} />
            </SyncProvider>
          </AccountGate>
        </DataProvider>
      ),
      index: TodayRoute,
      library: LibraryRoute,
      notebook: NotebookRoute,
      'book/[bookId]': BookRoute,
      'reader/[textId]': ReaderRoute,
      'podcasts/index': PodcastsRoute,
      'podcasts/episodes': EpisodesRoute,
      'listen/[episodeId]': ListenRoute,
    },
    { initialUrl },
  );
}
