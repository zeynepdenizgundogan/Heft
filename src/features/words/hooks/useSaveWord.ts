import { useCallback } from 'react';

import { useData, useKeep, type SavedWord } from '@/data';

import { createSavedWord, type WordDraft } from '../model/savedWord';

/** Puts a word in the notebook, or a corrected one in the place of the `old` one. */
export function useSaveWord() {
  const { words } = useData();
  const { saving, failed, keep } = useKeep(words);
  const save = useCallback(
    (draft: WordDraft, old?: SavedWord) => keep(createSavedWord(draft, old?.createdAt ?? Date.now()), old),
    [keep],
  );
  return { saving, failed, save };
}
