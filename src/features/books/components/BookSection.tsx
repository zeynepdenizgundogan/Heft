import { StyleSheet, View } from 'react-native';

import { spacing } from '@/shared/theme';
import { AppText, EmptyState } from '@/shared/ui';

import { useBooks } from '../hooks/useBooks';
import { formatSize } from '../model/formatSize';
import { strings } from '../strings';
import { AddBook } from './AddBook';
import { BookCard } from './BookCard';

/** The owner's books in the library. */
export function BookSection() {
  const { supported, books, room, refresh } = useBooks();
  const used = books?.reduce((sum, { size }) => sum + size, 0) ?? 0;
  return (
    <View style={styles.section}>
      <AppText variant="heading" accessibilityRole="header">
        {strings.title}
      </AppText>
      {!supported && <AppText color="textSecondary">{strings.onlyOnSite}</AppText>}
      {supported && room !== null && (
        <AppText variant="caption" color="textSecondary">
          {strings.used(formatSize(used), formatSize(room))}
        </AppText>
      )}
      {books?.length === 0 && <EmptyState title={strings.empty} hint={strings.emptyHint} />}
      {books?.map((book) => <BookCard key={book.id} book={book} onChange={refresh} />)}
      {books && <AddBook books={books} onAdded={refresh} />}
    </View>
  );
}

const styles = StyleSheet.create({ section: { gap: spacing.m, paddingTop: spacing.xl } });
