import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useData, type SavedWord } from '@/data';
import { useAsyncError } from '@/shared/lib/useAsyncError';

/** Saved words, newest first. Null while loading. Refreshed whenever the screen is shown. */
export function useSavedWords(limit?: number) {
  const { words: repository } = useData();
  const [words, setWords] = useState<SavedWord[] | null>(null);
  const fail = useAsyncError();

  const reload = useCallback(
    () => repository.list(limit).then(setWords).catch(fail),
    [repository, limit, fail],
  );

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return { words, reload };
}
