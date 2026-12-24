import { useState } from 'react';

import { useData, useStored, type SavedWord } from '@/data';
import { findSaved, isSaved, useSaveWord } from '@/features/words';

import type { Explained } from '../model';

interface Tapped {
  word: string;
  meaning: string;
  textId: string;
}

/**
 * Saving the word in the sheet. `explained` is what the dictionary says. Without it the user can
 * change the word and its meaning. While `busy`, the dictionary has not answered yet.
 */
export function useWordForm(tapped: Tapped, explained: Explained | null, busy: boolean) {
  const { words: repository } = useData();
  const [word, setWord] = useState(tapped.word);
  const [meaning, setMeaning] = useState(tapped.meaning);
  const [writtenNotes, setNotes] = useState<string | null>(null);
  const savedWords = useStored(repository.list);
  /** What this sheet has saved. Saving again corrects it instead of adding a second word. */
  const [ownEntry, setOwnEntry] = useState<SavedWord | null>(null);
  const { saving, failed, save: put } = useSaveWord();

  const known = ownEntry ? [ownEntry, ...(savedWords ?? [])] : (savedWords ?? []);
  const shown = explained
    ? { word: explained.word, meaning: explained.details.senses[0]?.meaning ?? '', details: explained.details }
    : { word, meaning };
  const same = findSaved(known, shown);
  /** Saved without internet, or before the dictionary, with the short meaning. */
  const short = explained && findSaved(known.filter(({ details }) => !details), { ...tapped, word: explained.word });
  const old = ownEntry ?? same ?? short ?? undefined;
  const notes = writtenNotes ?? old?.notes ?? '';
  const saved = isSaved(known, { ...shown, notes });
  const canSave = savedWords !== undefined && !busy && !saving && !saved && shown.word.trim() !== '';

  const save = async () => {
    if (!canSave) return;
    const details = explained?.details ?? same?.details;
    const draft = {
      ...shown,
      ...(details && { details }),
      notes,
      // Only words from before the dictionary have one.
      sentence: old?.sentence ?? '',
      textId: old?.textId ?? tapped.textId,
    };
    const entry = await put(draft, old);
    if (entry) setOwnEntry(entry);
  };

  return { word, setWord, meaning, setMeaning, notes, setNotes, saved, canSave, failed, save };
}
