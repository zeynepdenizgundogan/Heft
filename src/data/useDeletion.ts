import { useCallback, useState } from 'react';

import { newId } from '@/shared/lib/newId';
import { useAsyncError } from '@/shared/lib/useAsyncError';

import type { Store } from './useKeep';

/** Deletes words or sentences, and takes the last deletion back. */
export function useDeletion<T extends { id: string }>(repository: Store<T>) {
  const [deleted, setDeleted] = useState<T | null>(null);
  const fail = useAsyncError();

  const remove = useCallback(
    (item: T) => {
      repository
        .remove(item.id)
        .then(() => setDeleted(item))
        .catch(fail);
    },
    [repository, fail],
  );

  const undo = () => {
    if (!deleted) return;
    // Another one may be deleted meanwhile. Its Undo must stay.
    const forget = () => setDeleted((latest) => (latest === deleted ? null : latest));
    repository
      .put({ ...deleted, id: newId() })
      .then(forget)
      .catch(fail);
  };

  return { remove, deleted, undo, dismiss: () => setDeleted(null) };
}
