import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Book } from '@/data';
import { strings as shared } from '@/shared/strings';
import { spacing } from '@/shared/theme';
import { AppText, Button, IconButton } from '@/shared/ui';

import { useOriginal } from '../hooks/useOriginal';
import { strings } from '../strings';
import { OriginalPicture } from './OriginalPicture';
import { TurnBar } from './TurnBar';

interface OriginalPageProps {
  book: Book;
  /** Where to start, from 0. */
  firstPage: number;
  onClose: () => void;
}

/** A page as it was printed, for when Heft read something wrong. */
export function OriginalPage({ book, firstPage, onClose }: OriginalPageProps) {
  const [page, setPage] = useState(firstPage);
  const { original, problem, retry, fail } = useOriginal(book);
  return (
    <>
      <View style={styles.header}>
        <IconButton icon="chevron-left" label={shared.common.back} onPress={onClose} />
        <AppText variant="heading" accessibilityRole="header">
          {strings.original}
        </AppText>
      </View>
      {problem && (
        <View style={styles.padded}>
          <AppText color="error" accessibilityLiveRegion="assertive">
            {problem}
          </AppText>
          <Button label={strings.retry} onPress={retry} />
        </View>
      )}
      {!problem && !original && (
        <View style={styles.padded}>
          <AppText accessibilityLiveRegion="polite">{strings.loadingOriginal}</AppText>
        </View>
      )}
      {original && <OriginalPicture original={original} page={page} onFail={fail} />}
      {original && (
        <TurnBar
          page={page}
          pages={book.pages}
          onStep={(direction) => setPage(page + direction)}
          canStep={(direction) => page + direction >= 0 && page + direction < book.pages}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.s, paddingHorizontal: spacing.xs },
  padded: { flex: 1, gap: spacing.m, padding: spacing.l },
});
