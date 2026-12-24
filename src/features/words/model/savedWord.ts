import type { SavedWord, WordRepository } from '@/data';

export type WordDraft = Omit<SavedWord, 'id' | 'createdAt'>;
type Meant = Pick<WordDraft, 'word' | 'meaning'>;

const clean = (text: string) => text.normalize('NFC').trim().replace(/\s+/g, ' ');
/** Notes may have several lines. */
const cleanNotes = (notes = '') => notes.normalize('NFC').trim();

/** A removed id never comes back, because other devices are told to remove it. */
export const newWordId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export function createSavedWord({ notes, ...draft }: WordDraft, now: number): SavedWord {
  return {
    ...draft,
    word: clean(draft.word),
    meaning: clean(draft.meaning),
    ...(cleanNotes(notes) && { notes: cleanNotes(notes) }),
    id: newWordId(),
    createdAt: now,
  };
}

/** The same word may be saved again with another meaning, because many German words have several. */
export function findSaved(saved: SavedWord[], draft: Meant): SavedWord | undefined {
  const word = clean(draft.word);
  const meaning = clean(draft.meaning);
  return saved.find((entry) => entry.word === word && entry.meaning === meaning);
}

/** Whether nothing about it is new, also not the notes. */
export function isSaved(saved: SavedWord[], { notes, ...draft }: Meant & { notes?: string }): boolean {
  return findSaved(saved.filter((entry) => cleanNotes(entry.notes) === cleanNotes(notes)), draft) !== undefined;
}

/** A stored word never changes, so the corrected one takes the place of the old one. */
export async function replaceWord(
  repository: WordRepository,
  draft: WordDraft,
  old: SavedWord,
): Promise<SavedWord> {
  const entry = createSavedWord(draft, old.createdAt);
  await repository.put(entry);
  await repository.remove(old.id);
  return entry;
}
