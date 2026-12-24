import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { AppState } from 'react-native';

import { refreshBooks, useData, type Book } from '@/data';
import { useSession } from '@/features/account';

const SOON_MS = 1_000;

/**
 * Remembers the page the user is on, and shares it when Heft is opened or left. `start` is where to
 * open the book: it changes when the user went on reading on another device, but not while they are
 * busy with a word or a sentence here.
 */
export function usePlace(book: Book, busyRef: RefObject<boolean>) {
  const { id } = book;
  const { books, bookshelf } = useData();
  const { session } = useSession();
  const [start, setStart] = useState({ page: book.page, at: book.pageAt });
  const [page, setPage] = useState(book.page);
  const known = useRef(book.pageAt);
  const unsaved = useRef<number | null>(null);
  const asking = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const save = useCallback(async () => {
    clearTimeout(timer.current);
    if (unsaved.current === null || asking.current) return;
    const latest = unsaved.current;
    unsaved.current = null;
    known.current = Date.now();
    await books?.setPage(id, latest, known.current);
  }, [books, id]);

  const saveSoon = useCallback(() => {
    clearTimeout(timer.current);
    // Losing the place is not worth an error message.
    timer.current = setTimeout(() => void save().catch(() => undefined), SOON_MS);
  }, [save]);

  const turn = useCallback(
    (next: number) => {
      setPage(next);
      unsaved.current = next;
      saveSoon();
    },
    [saveSoon],
  );

  const share = useCallback(async () => {
    if (!books || asking.current) return;
    await save();
    // A page that is turned now waits: the user may not have seen yet where they really stopped.
    asking.current = true;
    try {
      await refreshBooks(books, bookshelf, session);
      const now = (await books.list()).find((one) => one.id === id);
      if (now && now.pageAt > known.current && !busyRef.current) {
        known.current = now.pageAt;
        unsaved.current = null;
        setPage(now.page);
        setStart({ page: now.page, at: now.pageAt });
      }
    } finally {
      asking.current = false;
      await save();
    }
  }, [books, bookshelf, session, id, busyRef, save]);

  useEffect(() => {
    const quietly = () => void share().catch(() => undefined);
    quietly();
    const appState = AppState.addEventListener('change', quietly);
    return () => {
      appState.remove();
      quietly();
    };
  }, [share]);

  return { start, page, turn };
}
