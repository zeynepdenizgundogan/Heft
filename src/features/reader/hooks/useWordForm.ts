import { useState } from 'react';

import { useData, useStored, type SavedWord } from '@/data';
import { createSavedWord, isSaved, type WordDraft } from '@/features/words';

/** The editable word in the sheet, and saving it. */
export function useWordForm(tapped: WordDraft) {
  const { words: repository } = useData();
  const [word, setWord] = useState(tapped.word);
  const [meaning, setMeaning] = useState(tapped.meaning);
  const savedWords = useStored(repository.list);
  /** What this sheet has saved. Saving again corrects it instead of adding a second word. */
  const [ownEntry, setOwnEntry] = useState<SavedWord | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const known = ownEntry ? [ownEntry, ...(savedWords ?? [])] : (savedWords ?? []);
  const saved = isSaved(known, { word, meaning });
  const canSave = savedWords !== undefined && !saving && !saved && word.trim() !== '';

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
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  };

  return { word, setWord, meaning, setMeaning, saved, canSave, failed, save };
}
