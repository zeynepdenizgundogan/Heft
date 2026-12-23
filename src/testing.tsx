/** Helpers for component tests: a whole app with storage that lives in memory. */
import { renderRouter } from 'expo-router/testing-library';
import { Stack } from 'expo-router';

import { bundledContent } from '@content';
import {
  DataProvider,
  DEFAULT_PREFERENCES,
  type Account,
  type AppData,
  type Episode,
  type PodcastHelper,
  type Preferences,
  type SavedWord,
  type Session,
  type Transcript,
} from '@/data';

import { AccountGate } from '@/features/account';

import LibraryRoute from './app/(tabs)/library';
import TodayRoute from './app/(tabs)/index';
import WordsRoute from './app/(tabs)/words';
import ListenRoute from './app/listen/[episodeId]';
import EpisodesRoute from './app/podcasts/episodes';
import PodcastsRoute from './app/podcasts';
import ReaderRoute from './app/reader/[textId]';

interface InitialData {
  words?: SavedWord[];
  library?: AppData['library'];
  episodes?: { episode: Episode; transcript: Transcript }[];
  preferences?: Partial<Preferences>;
  podcastHelper?: Partial<PodcastHelper>;
  /** Who is logged in when the app opens. Null shows the log-in page. */
  session?: Session | null;
  account?: Partial<Account>;
}

export const OWNER: Session = { email: 'owner@example.com', token: 'secret' };

const unexpected = () => Promise.reject(new Error('This test did not expect to use the network.'));

export function memoryData(initial: InitialData = {}) {
  let words = initial.words ?? [];
  let episodes = initial.episodes ?? [];
  let preferences: Preferences = { ...DEFAULT_PREFERENCES, ...initial.preferences };
  let session = initial.session === undefined ? OWNER : initial.session;
  const data: AppData = {
    library: initial.library ?? bundledContent,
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
    episodes: {
      list: async () =>
        episodes.map(({ episode }) => episode).sort((a, b) => b.addedAt - a.addedAt),
      add: async (episode, transcript) => {
        episodes = [...episodes, { episode, transcript }];
      },
      transcript: async (id) =>
        episodes.find(({ episode }) => episode.id === id)?.transcript ?? null,
      openAudio: async (id) =>
        episodes.some(({ episode }) => episode.id === id)
          ? { uri: `memory:${id}`, close: () => undefined }
          : null,
      setPosition: async (id, position) => {
        episodes = episodes.map((entry) =>
          entry.episode.id === id ? { ...entry, episode: { ...entry.episode, position } } : entry,
        );
      },
      remove: async (id) => {
        episodes = episodes.filter(({ episode }) => episode.id !== id);
      },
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
      audio: unexpected,
      transcript: unexpected,
      ...initial.podcastHelper,
    },
    preferences: {
      load: async () => preferences,
      set: async (key, value) => {
        preferences = { ...preferences, [key]: value };
      },
    },
  };
  return data;
}

export function renderApp(data: AppData, initialUrl: string) {
  return renderRouter(
    {
      _layout: () => (
        <DataProvider data={data}>
          <AccountGate>
            <Stack screenOptions={{ headerShown: false }} />
          </AccountGate>
        </DataProvider>
      ),
      index: TodayRoute,
      library: LibraryRoute,
      words: WordsRoute,
      'reader/[textId]': ReaderRoute,
      'podcasts/index': PodcastsRoute,
      'podcasts/episodes': EpisodesRoute,
      'listen/[episodeId]': ListenRoute,
    },
    { initialUrl },
  );
}
