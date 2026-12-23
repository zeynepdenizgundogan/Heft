import type { SavedWord } from '@/data';

export type WordDraft = Omit<SavedWord, 'id' | 'createdAt'>;

const clean = (text: string) => text.normalize('NFC').trim().replace(/\s+/g, ' ');

/** A removed id never comes back, because other devices are told to remove it. */
export const newWordId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export function createSavedWord(draft: WordDraft, now: number): SavedWord {
  return {
    ...draft,
    word: clean(draft.word),
    meaning: clean(draft.meaning),
    id: newWordId(),
    createdAt: now,
  };
}

/** The same word may be saved again with another meaning, because many German words have several. */
export function isSaved(saved: SavedWord[], draft: Pick<WordDraft, 'word' | 'meaning'>): boolean {
  const word = clean(draft.word);
  const meaning = clean(draft.meaning);
  return saved.some((entry) => entry.word === word && entry.meaning === meaning);
}
