import type { ListedBook } from '@/data';
import { useAnnouncement } from '@/shared/lib/useAnnouncement';
import { useReducedMotion } from '@/shared/lib/useReducedMotion';
import { AppText, BottomSheet, Button, TextField } from '@/shared/ui';

import { useAddBook } from '../hooks/useAddBook';
import { formatSize } from '../model/formatSize';
import { strings } from '../strings';

interface AddBookProps {
  /** The ones that could be deleted when there is no room. */
  books: ListedBook[];
  onAdded: () => void;
}

export function AddBook({ books, onAdded }: AddBookProps) {
  const reducedMotion = useReducedMotion();
  const { picked, pick, cancel, rename, add, progress, full, problem } = useAddBook(onAdded);
  const draft = picked.status === 'ready' ? picked.draft : null;
  const refused = picked.status === 'refused' ? picked.reason : problem;
  useAnnouncement(refused);
  return (
    <>
      <Button kind="quiet" label={strings.add} onPress={() => void pick()} />
      {picked.status !== 'none' && (
        // While the book is on its way the sheet stays, because closing Heft would stop it.
        <BottomSheet onClose={() => progress === null && cancel()} animated={!reducedMotion}>
          {picked.status === 'reading' && <AppText accessibilityLiveRegion="polite">{strings.reading}</AppText>}
          {draft && (
            <>
              <TextField
                label={strings.name}
                value={draft.title}
                onChangeText={(title) => rename(draft, title)}
                editable={progress === null}
                accessibilityLanguage="de"
              />
              <AppText color="textSecondary">
                {strings.details(draft.pages.length, formatSize(draft.file.byteLength))}
              </AppText>
            </>
          )}
          {refused && (
            <AppText color="error" accessibilityLiveRegion="assertive">
              {refused}
            </AppText>
          )}
          {full && <NoRoom books={books} />}
          {progress !== null && <AppText accessibilityLiveRegion="polite">{strings.sending(progress)}</AppText>}
          {draft && (
            <Button
              label={problem || full ? strings.retry : strings.save}
              disabled={progress !== null || draft.title.trim() === ''}
              onPress={() => add(draft)}
            />
          )}
        </BottomSheet>
      )}
    </>
  );
}

function NoRoom({ books }: { books: ListedBook[] }) {
  return (
    <>
      <AppText color="error" accessibilityLiveRegion="assertive">
        {strings.full}
      </AppText>
      {books
        .toSorted((a, b) => b.size - a.size)
        .map(({ id, title, size }) => (
          <AppText key={id}>
            {title} · {formatSize(size)}
          </AppText>
        ))}
    </>
  );
}
