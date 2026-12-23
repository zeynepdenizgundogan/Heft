import { useEffect, useState } from 'react';

import { useData, type SavedWord } from '@/data';
import { createSavedWord, isSaved } from '@/features/words';
import { useAsyncError } from '@/shared/lib/useAsyncError';

interface TappedWord {
  word: string;
  meaning: string;
  sentence: string;
  textId: string;
}

/** The editable word in the sheet, and saving it. */
export function useWordForm(tapped: TappedWord) {
  const { words: repository } = useData();
  const [word, setWord] = useState(tapped.word);
  const [meaning, setMeaning] = useState(tapped.meaning);
  const [savedWords, setSavedWords] = useState<SavedWord[] | null>(null);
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
    const entry = createSavedWord({ ...tapped, word, meaning }, Date.now());
    try {
      await repository.put(entry);
      setSavedWords([entry, ...savedWords]);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  };

  return { word, setWord, meaning, setMeaning, saved, canSave, failed, save };
}
