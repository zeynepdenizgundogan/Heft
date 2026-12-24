import { strings } from '@/shared/strings';
import { TextField } from '@/shared/ui';

/** Kept apart from the dictionary, so it is clear who said what. */
export function NotesField({ notes, onChange }: { notes: string; onChange: (notes: string) => void }) {
  return (
    <TextField
      label={strings.word.notes}
      value={notes}
      onChangeText={onChange}
      placeholder={strings.word.notesExample}
      multiline
    />
  );
}
