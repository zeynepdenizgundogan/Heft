import { useCallback, useState } from 'react';

import { useData, type SavedWord } from '@/data';
import { useAsyncError } from '@/shared/lib/useAsyncError';

import { newWordId } from '../model/savedWord';
import { useSavedWords } from './useSavedWords';

/** The Words screen: the list, deleting, and taking the last deletion back. */
export function useNotebook() {
  const { words: repository } = useData();
  const words = useSavedWords();
  const [deleted, setDeleted] = useState<SavedWord | null>(null);
  const fail = useAsyncError();

  const remove = useCallback(
    (word: SavedWord) => {
      repository
        .remove(word.id)
        .then(() => setDeleted(word))
        .catch(fail);
    },
    [repository, fail],
  );

  const undo = () => {
    if (!deleted) return;
    // Another word may be deleted meanwhile. Its Undo must stay.
    const forget = () => setDeleted((latest) => (latest === deleted ? null : latest));
    repository
      .put({ ...deleted, id: newWordId() })
      .then(forget)
      .catch(fail);
  };

  return { words, remove, deleted, undo, dismiss: () => setDeleted(null) };
}
