import { useState } from 'react';

import { useData, useStored, type MarkColor, type SavedWord } from '@/data';
import { markAt, withMark, type Place } from '@/features/sentences';
import { findSaved, isSaved, useSaveWord } from '@/features/words';

import type { Explained } from '../model';

interface Tapped {
  word: string;
  meaning: string;
  /** Where it was tapped. */
  place: Place;
}

/**
 * Saving the word in the sheet. `explained` is what the dictionary says. Without it the user can
 * change the word and its meaning. While `busy`, the dictionary has not answered yet.
 */
export function useWordForm(tapped: Tapped, explained: Explained | null, busy: boolean) {
  const { words: repository } = useData();
  const [writtenWord, setWord] = useState<string | null>(null);
  const [writtenMeaning, setMeaning] = useState<string | null>(null);
  const [writtenNotes, setNotes] = useState<string | null>(null);
  /** Undefined until the user picks one. Null is no color. */
  const [pickedColor, setColor] = useState<MarkColor | null>();
  const savedWords = useStored(repository.list);
  /** What this sheet has saved. Saving again corrects it instead of adding a second word. */
  const [ownEntry, setOwnEntry] = useState<SavedWord | null>(null);
  const { saving, failed, save: put } = useSaveWord();

  const known = ownEntry ? [ownEntry, ...(savedWords ?? [])] : (savedWords ?? []);
  /** The word with a color at this place is this one, also when its meaning is another. */
  const here = ownEntry ?? known.find(({ marks }) => markAt(marks, tapped.place));
  const word = writtenWord ?? here?.word ?? tapped.word;
  const meaning = writtenMeaning ?? here?.meaning ?? tapped.meaning;
  const shown = explained
    ? { word: explained.word, meaning: explained.details.senses[0]?.meaning ?? '', details: explained.details }
    : { word, meaning };
  const same = findSaved(known, shown);
  /** Saved without internet, or before the dictionary, with the short meaning. */
  const short = explained && findSaved(known.filter(({ details }) => !details), { ...tapped, word: explained.word });
  const old = here ?? same ?? short ?? undefined;
  const notes = writtenNotes ?? old?.notes ?? '';
  const color = pickedColor === undefined ? (markAt(old?.marks, tapped.place)?.color ?? null) : pickedColor;
  const marks = withMark(old?.marks, tapped.place, color);
  const saved = isSaved(known, { ...shown, notes, marks });
  const canSave = savedWords !== undefined && !busy && !saving && !saved && shown.word.trim() !== '';

  const save = async () => {
    if (!canSave) return;
    const details = explained?.details ?? same?.details;
    const draft = {
      ...shown,
      ...(details && { details }),
      notes,
      ...(marks && { marks }),
      // Only words from before the dictionary have one.
      sentence: old?.sentence ?? '',
      textId: old?.textId ?? tapped.place.textId,
    };
    const entry = await put(draft, old);
    if (entry) setOwnEntry(entry);
  };

  return { word, setWord, meaning, setMeaning, notes, setNotes, color, setColor, saved, canSave, failed, save };
}
