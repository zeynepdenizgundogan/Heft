/** Helpers for component tests: a whole app with storage that lives in memory. */
import { renderRouter } from 'expo-router/testing-library';
import { Stack } from 'expo-router';

import { bundledContent } from '@content';
import { DataProvider, DEFAULT_PREFERENCES, type AppData, type SavedWord } from '@/data';

import LibraryRoute from './app/(tabs)/library';
import TodayRoute from './app/(tabs)/index';
import WordsRoute from './app/(tabs)/words';
import ReaderRoute from './app/reader/[textId]';

export function memoryData(initial: { words?: SavedWord[]; library?: AppData['library'] } = {}) {
  let words = initial.words ?? [];
  let preferences = DEFAULT_PREFERENCES;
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
          <Stack screenOptions={{ headerShown: false }} />
        </DataProvider>
      ),
      index: TodayRoute,
      library: LibraryRoute,
      words: WordsRoute,
      'reader/[textId]': ReaderRoute,
    },
    { initialUrl },
  );
}
