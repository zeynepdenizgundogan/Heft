import { useState } from 'react';

import { useData, type SavedWord } from '@/data';

import { isSaved, replaceWord } from '../model/savedWord';

/** The user's own notes about a saved word. */
export function useNotes(word: SavedWord) {
  const { words: repository } = useData();
  const [entry, setEntry] = useState(word);
  const [notes, setNotes] = useState(word.notes ?? '');
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const saved = isSaved([entry], { ...entry, notes });

  const save = async () => {
    setSaving(true);
    setFailed(false);
    try {
      setEntry(await replaceWord(repository, { ...entry, notes }, entry));
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  };

  return { notes, setNotes, saved, canSave: !saved && !saving, failed, save };
}
