import { useState } from 'react';

import type { SavedWord } from '@/data';

import { isSaved } from '../model/savedWord';
import { useSaveWord } from './useSaveWord';

/** The user's own notes about a saved word. */
export function useNotes(word: SavedWord) {
  const [entry, setEntry] = useState(word);
  const [notes, setNotes] = useState(word.notes ?? '');
  const { saving, failed, save } = useSaveWord();
  const saved = isSaved([entry], { ...entry, notes });

  return {
    notes,
    setNotes,
    saved,
    canSave: !saved && !saving,
    failed,
    save: async () => setEntry((await save({ ...entry, notes }, entry)) ?? entry),
  };
}
