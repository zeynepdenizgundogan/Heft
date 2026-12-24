import { useState } from 'react';

import { useData, useKeep, type MarkColor, type SavedSentence } from '@/data';
import { cleanNotes } from '@/shared/lib/clean';

import { createSentence, type SentenceDraft } from '../model/savedSentence';

/** The color and the note of a sentence. `old` is the one in the notebook, if it is there already. */
export function useSentenceForm(draft: SentenceDraft, old?: SavedSentence) {
  const { sentences } = useData();
  const { saving, failed, keep } = useKeep(sentences);
  const [kept, setKept] = useState(old);
  const [color, setColor] = useState<MarkColor>(draft.mark.color);
  const [notes, setNotes] = useState(draft.notes ?? '');
  const saved = kept?.mark.color === color && cleanNotes(kept.notes) === cleanNotes(notes);

  const save = async () => {
    const changed = { ...draft, notes, mark: { ...draft.mark, color } };
    const done = await keep(createSentence(changed, kept?.createdAt ?? Date.now()), kept);
    if (done) setKept(done);
    return done !== null;
  };
  return { color, setColor, notes, setNotes, saved, canSave: !saved && !saving, failed, save };
}
