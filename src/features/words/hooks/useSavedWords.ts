import { useCallback } from 'react';

import { useData, useStored, type SavedWord } from '@/data';

/** Saved words, newest first. Null while loading. */
export function useSavedWords(limit?: number): SavedWord[] | null {
  const { words: repository } = useData();
  const read = useCallback(() => repository.list(limit), [repository, limit]);
  return useStored(read) ?? null;
}
