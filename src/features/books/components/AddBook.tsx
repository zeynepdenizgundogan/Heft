import type { ListedBook } from '@/data';
import { useReducedMotion } from '@/shared/lib/useReducedMotion';
import { AppText, BottomSheet, Button, TextField } from '@/shared/ui';

import { useAddBook } from '../hooks/useAddBook';
import { formatSize } from '../model/formatSize';
import type { ReadProgress } from '../pdf/readBook';
import { strings } from '../strings';

interface AddBookProps {
  /** The ones that could be deleted when there is no room. */
  books: ListedBook[];
  onAdded: () => void;
}

export function AddBook({ books, onAdded }: AddBookProps) {
  const reducedMotion = useReducedMotion();
  const { picked, pick, close, rename, add, progress, full, problem } = useAddBook(onAdded);
  const draft = picked.status === 'ready' ? picked.draft : null;
  const printed = draft?.reading.parts.filter((part) => part.kind === 'picture' && part.lines).length ?? 0;
  const refused = picked.status === 'refused' ? picked.reason : problem;
  return (
    <>
      <Button kind="quiet" label={strings.add} onPress={() => void pick()} />
      {picked.status !== 'none' && (
        <BottomSheet onClose={close} animated={!reducedMotion}>
          {picked.status === 'reading' && <ReadingBook progress={picked.progress} />}
          {draft && (
            <>
              <TextField
                label={strings.name}
                value={draft.book.title}
                onChangeText={(title) => rename(draft, title)}
                editable={progress === null}
                accessibilityLanguage="de"
              />
              <AppText color="textSecondary">
                {strings.details(draft.book.pages, formatSize(draft.file.byteLength))}
              </AppText>
              {printed > 0 && <AppText color="textSecondary">{strings.printed(printed)}</AppText>}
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
              disabled={progress !== null || draft.book.title.trim() === ''}
              onPress={() => add(draft)}
            />
          )}
        </BottomSheet>
      )}
    </>
  );
}

function ReadingBook({ progress }: { progress: ReadProgress | null }) {
  return (
    <>
      <AppText accessibilityLiveRegion="polite">{progress?.scanned ? strings.scanning : strings.reading}</AppText>
      {progress && <AppText color="textSecondary">{strings.readingPage(progress.page, progress.pages)}</AppText>}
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
