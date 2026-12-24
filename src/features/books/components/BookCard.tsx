import Feather from '@expo/vector-icons/Feather';
import { useRouter } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import type { ListedBook } from '@/data';
import { useAnnouncement } from '@/shared/lib/useAnnouncement';
import { spacing, TOUCH_TARGET, useTheme } from '@/shared/theme';
import { AppText, Card, IconButton } from '@/shared/ui';

import { useDownloadBook } from '../hooks/useDownloadBook';
import { formatSize } from '../model/formatSize';
import { strings } from '../strings';

interface BookCardProps {
  book: ListedBook;
  onChange: () => void;
}

/** A book in the library, with a button that brings it to this device. */
export function BookCard({ book, onChange }: BookCardProps) {
  const router = useRouter();
  const theme = useTheme();
  const { download, progress, problem } = useDownloadBook(book, onChange);
  useAnnouncement(problem);
  const details = [strings.details(book.pages, formatSize(book.size)), book.pageAt > 0 && strings.onPage(book.page + 1)];
  return (
    <View style={styles.book}>
      <View style={styles.row}>
        <View style={styles.card}>
          <Card onPress={() => router.push({ pathname: '/book/[bookId]', params: { bookId: book.id } })}>
            <AppText variant="heading" accessibilityLanguage="de">
              {book.title}
            </AppText>
            <AppText variant="caption" color="textSecondary">
              {details.filter(Boolean).join(' · ')}
            </AppText>
            {book.onDevice && (
              <View style={styles.onDevice}>
                <Feather name="check-circle" size={16} color={theme.primary} />
                <AppText variant="caption" color="textSecondary">
                  {strings.onDevice}
                </AppText>
              </View>
            )}
          </Card>
        </View>
        {!book.onDevice &&
          (progress !== null ? (
            <ActivityIndicator
              accessibilityLabel={strings.downloading(book.title)}
              color={theme.primary}
              style={styles.busy}
            />
          ) : (
            <IconButton icon="download" label={strings.download(book.title)} color="primary" onPress={download} />
          ))}
      </View>
      {problem && (
        <AppText color="error" accessibilityLiveRegion="assertive">
          {problem}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  book: { gap: spacing.s },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.s },
  card: { flex: 1 },
  onDevice: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  busy: { width: TOUCH_TARGET, height: TOUCH_TARGET },
});
