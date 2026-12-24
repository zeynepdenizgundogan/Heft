import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { refreshBooks, useData, type Book } from '@/data';
import { useSession } from '@/features/account';

const SOON_MS = 1_000;

/** Remembers the page the user is on. Other devices hear about it when the user stops reading. */
export function usePlace({ id, page: first }: Book) {
  const { books, bookshelf } = useData();
  const { session } = useSession();
  const [page, setPage] = useState(first);
  const unsaved = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const save = useCallback(async () => {
    clearTimeout(timer.current);
    if (unsaved.current === null) return;
    const latest = unsaved.current;
    unsaved.current = null;
    await books?.setPage(id, latest, Date.now());
  }, [books, id]);

  const turn = useCallback(
    (next: number) => {
      setPage(next);
      unsaved.current = next;
      clearTimeout(timer.current);
      // Losing the place is not worth an error message.
      timer.current = setTimeout(() => void save().catch(() => undefined), SOON_MS);
    },
    [save],
  );

  useEffect(() => {
    const stop = () => {
      const share = async () => {
        await save();
        if (books) await refreshBooks(books, bookshelf, session);
      };
      share().catch(() => undefined);
    };
    const appState = AppState.addEventListener('change', stop);
    return () => {
      appState.remove();
      stop();
    };
  }, [save, books, bookshelf, session]);

  return { page, turn };
}
