import { useState } from 'react';

import type { ListedBook } from '@/data';
import { useAnnouncement } from '@/shared/lib/useAnnouncement';
import { useReducedMotion } from '@/shared/lib/useReducedMotion';
import { AppText, BottomSheet, Button, IconButton } from '@/shared/ui';

import { useDeleteBook } from '../hooks/useDeleteBook';
import { strings } from '../strings';

interface DeleteBookButtonProps {
  book: ListedBook;
  onRemovedDownload: () => void;
  onDeleted: () => void;
}

/** Asks whether to delete only the download or the whole book. */
export function DeleteBookButton({ book, onRemovedDownload, onDeleted }: DeleteBookButtonProps) {
  const reducedMotion = useReducedMotion();
  const [asking, setAsking] = useState(false);
  const { deleting, problem, removeDownload, deleteEverywhere } = useDeleteBook(book.id);
  useAnnouncement(problem);
  return (
    <>
      <IconButton icon="trash-2" label={strings.delete} color="textSecondary" onPress={() => setAsking(true)} />
      {asking && (
        <BottomSheet onClose={() => setAsking(false)} animated={!reducedMotion}>
          <AppText variant="heading">{strings.deleteTitle}</AppText>
          {book.onDevice && (
            <>
              <AppText color="textSecondary">{strings.removeDownloadHint}</AppText>
              <Button
                kind="quiet"
                label={strings.removeDownload}
                disabled={deleting}
                onPress={() => removeDownload(onRemovedDownload)}
              />
            </>
          )}
          <AppText color="textSecondary">{strings.deleteEverywhereHint}</AppText>
          {problem && (
            <AppText color="error" accessibilityLiveRegion="assertive">
              {problem}
            </AppText>
          )}
          <Button
            label={strings.deleteEverywhere}
            disabled={deleting}
            onPress={() => deleteEverywhere(onDeleted)}
          />
        </BottomSheet>
      )}
    </>
  );
}
