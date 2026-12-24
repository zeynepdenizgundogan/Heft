import { useCallback, useState } from 'react';

import { useData, type SavedWord } from '@/data';

import { createSavedWord, type WordDraft } from '../model/savedWord';

/**
 * Puts a word in the notebook. A stored word never changes, so a corrected one takes the place of
 * the `old` one. Resolves to null when saving failed.
 */
export function useSaveWord() {
  const { words: repository } = useData();
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const save = useCallback(
    async (draft: WordDraft, old?: SavedWord): Promise<SavedWord | null> => {
      setSaving(true);
      setFailed(false);
      const entry = createSavedWord(draft, old?.createdAt ?? Date.now());
      try {
        await repository.put(entry);
        if (old) await repository.remove(old.id);
        return entry;
      } catch {
        setFailed(true);
        return null;
      } finally {
        setSaving(false);
      }
    },
    [repository],
  );

  return { saving, failed, save };
}
