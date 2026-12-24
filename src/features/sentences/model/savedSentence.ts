import type { SavedSentence } from '@/data';
import { cleanNotes } from '@/shared/lib/clean';
import { newId } from '@/shared/lib/newId';

export type SentenceDraft = Omit<SavedSentence, 'id' | 'createdAt'>;

export function createSentence({ notes, ...draft }: SentenceDraft, now: number): SavedSentence {
  return {
    ...draft,
    ...(cleanNotes(notes) && { notes: cleanNotes(notes) }),
    id: newId(),
    createdAt: now,
  };
}
