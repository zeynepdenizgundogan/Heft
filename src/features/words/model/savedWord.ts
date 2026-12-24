import type { SavedWord } from '@/data';
import { clean, cleanNotes } from '@/shared/lib/clean';
import { newId } from '@/shared/lib/newId';

export type WordDraft = Omit<SavedWord, 'id' | 'createdAt'>;
type Meant = Pick<WordDraft, 'word' | 'meaning'>;
type Own = Pick<WordDraft, 'notes' | 'marks'>;

export function createSavedWord({ notes, ...draft }: WordDraft, now: number): SavedWord {
  return {
    ...draft,
    word: clean(draft.word),
    meaning: clean(draft.meaning),
    ...(cleanNotes(notes) && { notes: cleanNotes(notes) }),
    id: newId(),
    createdAt: now,
  };
}

/** The same word may be saved again with another meaning, because many German words have several. */
export function findSaved(saved: SavedWord[], draft: Meant): SavedWord | undefined {
  const word = clean(draft.word);
  const meaning = clean(draft.meaning);
  return saved.find((entry) => entry.word === word && entry.meaning === meaning);
}

const own = ({ notes, marks = [] }: Own) => JSON.stringify([cleanNotes(notes), marks]);

/** Whether nothing about it is new, also not the notes and the colors. */
export function isSaved(saved: SavedWord[], draft: Meant & Own): boolean {
  return findSaved(saved.filter((entry) => own(entry) === own(draft)), draft) !== undefined;
}
