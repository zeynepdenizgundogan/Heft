import { useCallback, useState } from 'react';

import { useData, type SavedWord } from '@/data';
import { useAsyncError } from '@/shared/lib/useAsyncError';

import { useSavedWords } from './useSavedWords';

/** The Words screen: the list, deleting, and taking the last deletion back. */
export function useNotebook() {
  const { words: repository } = useData();
  const { words, reload } = useSavedWords();
  const [deleted, setDeleted] = useState<SavedWord | null>(null);
  const fail = useAsyncError();

  const remove = useCallback(
    (word: SavedWord) => {
      repository
        .remove(word.id)
        .then(() => setDeleted(word))
        .then(reload)
        .catch(fail);
    },
    [repository, reload, fail],
  );

  const undo = () => {
    if (!deleted) return;
    repository
      .put(deleted)
      .then(() => setDeleted(null))
      .then(reload)
      .catch(fail);
  };

  return { words, remove, deleted, undo, dismiss: () => setDeleted(null) };
}
