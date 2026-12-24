import { useState } from 'react';

import { useData, useStored, type SavedWord } from '@/data';
import { createSavedWord, findSaved, isSaved, replaceWord } from '@/features/words';

import type { Explained } from '../model';

interface Tapped {
  word: string;
  meaning: string;
  textId: string;
}

/**
 * Saving the word in the sheet. `explained` is what the dictionary says. Without it the user can
 * change the word and its meaning.
 */
export function useWordForm(tapped: Tapped, explained: Explained | null) {
  const { words: repository } = useData();
  const [word, setWord] = useState(tapped.word);
  const [meaning, setMeaning] = useState(tapped.meaning);
  const [writtenNotes, setNotes] = useState<string | null>(null);
  const savedWords = useStored(repository.list);
  /** What this sheet has saved. Saving again corrects it instead of adding a second word. */
  const [ownEntry, setOwnEntry] = useState<SavedWord | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const known = ownEntry ? [ownEntry, ...(savedWords ?? [])] : (savedWords ?? []);
  const shown = explained
    ? { word: explained.word, meaning: explained.details.senses[0]?.meaning ?? '', details: explained.details }
    : { word, meaning };
  const old = ownEntry ?? findSaved(known, shown);
  const notes = writtenNotes ?? old?.notes ?? '';
  const saved = isSaved(known, { ...shown, notes });
  const canSave = savedWords !== undefined && !saving && !saved && shown.word.trim() !== '';

  const save = async () => {
    if (!canSave) return;
    setSaving(true);
    setFailed(false);
    // The dictionary has sentences of its own.
    const draft = { ...shown, notes, sentence: '', textId: tapped.textId };
    try {
      if (old) {
        setOwnEntry(await replaceWord(repository, draft, old));
      } else {
        const entry = createSavedWord(draft, Date.now());
        await repository.put(entry);
        setOwnEntry(entry);
      }
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  };

  return { word, setWord, meaning, setMeaning, notes, setNotes, saved, canSave, failed, save };
}
