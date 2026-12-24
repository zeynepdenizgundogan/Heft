import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { refreshBooks, ServerError, useData, type ListedBook, type Shelf } from '@/data';
import { useSession } from '@/features/account';
import { useAsyncError } from '@/shared/lib/useAsyncError';

/** The books of the owner. They are made the same as on the server whenever they come on the screen. */
export function useBooks() {
  const { books: store, bookshelf } = useData();
  const { session, expire } = useSession();
  const [books, setBooks] = useState<ListedBook[]>();
  /** Null until the server has told. */
  const [shelf, setShelf] = useState<Shelf | null>(null);
  const fail = useAsyncError();

  const refresh = useCallback(async () => {
    if (!store) return;
    const show = async () => setBooks(await store.list());
    await show();
    try {
      setShelf(await refreshBooks(store, bookshelf, session));
      await show();
    } catch (error) {
      // Without internet the list from last time is good enough.
      if (!(error instanceof ServerError)) throw error;
      if (error.problem === 'signedOut') await expire();
    }
  }, [store, bookshelf, session, expire]);

  const start = useCallback(() => void refresh().catch(fail), [refresh, fail]);
  useFocusEffect(start);
  useEffect(() => {
    const appState = AppState.addEventListener('change', start);
    return () => appState.remove();
  }, [start]);

  return { supported: store !== null, books, shelf, refresh: start };
}
