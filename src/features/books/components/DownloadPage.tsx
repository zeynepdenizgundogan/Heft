import { StyleSheet, View } from 'react-native';

import type { ListedBook } from '@/data';
import { useAnnouncement } from '@/shared/lib/useAnnouncement';
import { spacing } from '@/shared/theme';
import { AppText, Button } from '@/shared/ui';

import { useDownloadBook } from '../hooks/useDownloadBook';
import { formatSize } from '../model/formatSize';
import { strings } from '../strings';

/** A book that is only on Heft's server. */
export function DownloadPage({ book, onReady }: { book: ListedBook; onReady: () => void }) {
  const { download, progress, problem } = useDownloadBook(book, onReady);
  useAnnouncement(problem);
  return (
    <View style={styles.page}>
      <AppText variant="title" accessibilityRole="header" accessibilityLanguage="de">
        {book.title}
      </AppText>
      <AppText variant="caption" color="textSecondary">
        {strings.details(book.pages, formatSize(book.size))}
      </AppText>
      <AppText color="textSecondary">{strings.away}</AppText>
      {problem && (
        <AppText color="error" accessibilityLiveRegion="assertive">
          {problem}
        </AppText>
      )}
      {progress === null ? (
        <Button label={problem ? strings.retry : strings.downloadIt} onPress={download} />
      ) : (
        <AppText accessibilityLiveRegion="polite">{strings.progress(progress)}</AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ page: { gap: spacing.m, padding: spacing.l, paddingTop: spacing.s } });
