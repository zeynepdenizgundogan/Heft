import { useEffect, useState } from 'react';

import { useData, type SavedWord } from '@/data';
import { createSavedWord, isSaved, type WordDraft } from '@/features/words';
import { useAsyncError } from '@/shared/lib/useAsyncError';

/** The editable word in the sheet, and saving it. */
export function useWordForm(tapped: WordDraft) {
  const { words: repository } = useData();
  const [word, setWord] = useState(tapped.word);
  const [meaning, setMeaning] = useState(tapped.meaning);
  const [savedWords, setSavedWords] = useState<SavedWord[] | null>(null);
  /** What this sheet has saved. Saving again corrects it instead of adding a second word. */
  const [ownEntry, setOwnEntry] = useState<SavedWord | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const fail = useAsyncError();

  useEffect(() => {
    repository.list().then(setSavedWords).catch(fail);
  }, [repository, fail]);

  const saved = savedWords !== null && isSaved(savedWords, { word, meaning });
  const canSave = savedWords !== null && !saving && !saved && word.trim() !== '';

  const save = async () => {
    if (!canSave) return;
    setSaving(true);
    setFailed(false);
    const created = createSavedWord({ ...tapped, word, meaning }, Date.now());
    const entry = ownEntry ? { ...created, createdAt: ownEntry.createdAt } : created;
    try {
      await repository.put(entry);
      if (ownEntry) await repository.remove(ownEntry.id);
      setOwnEntry(entry);
      setSavedWords([entry, ...savedWords.filter((other) => other.id !== ownEntry?.id)]);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  };

  return { word, setWord, meaning, setMeaning, saved, canSave, failed, save };
}
