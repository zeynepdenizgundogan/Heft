import { useEffect, useState } from 'react';

import { useData, type BookView } from '@/data';
import { useAsyncError } from '@/shared/lib/useAsyncError';

/** How books are read on this device. Null while loading. */
export function useBookView() {
  const { preferences } = useData();
  const [view, setView] = useState<BookView | null>(null);
  const fail = useAsyncError();
  useEffect(() => {
    preferences
      .load()
      .then(({ bookView }) => setView(bookView))
      .catch(fail);
  }, [preferences, fail]);
  const change = (next: BookView) => {
    setView(next);
    preferences.set('bookView', next).catch(fail);
  };
  return { view, change };
}
