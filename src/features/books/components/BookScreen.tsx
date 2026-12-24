import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useGoBack } from '@/shared/lib/useGoBack';
import { strings as shared } from '@/shared/strings';
import { spacing, useTheme } from '@/shared/theme';
import { EmptyState, IconButton } from '@/shared/ui';

import { useOpenBook } from '../hooks/useOpenBook';
import { strings } from '../strings';
import { DeleteBookButton } from './DeleteBookButton';
import { DownloadPage } from './DownloadPage';
import { OpenBookPage } from './OpenBookPage';

export function BookScreen({ bookId }: { bookId: string }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const goBack = useGoBack('/library');
  const { opened, reload } = useOpenBook(bookId);
  const deleteButton = 'book' in opened && (
    // A new one after the download was removed, so that its question is closed.
    <DeleteBookButton key={opened.status} book={opened.book} onRemovedDownload={reload} onDeleted={goBack} />
  );
  return (
    <View
      style={[
        styles.screen,
        { backgroundColor: theme.background, paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}>
      {opened.status === 'missing' && (
        <View style={styles.padded}>
          <EmptyState
            title={strings.missing}
            hint={strings.missingHint}
            action={{ label: strings.openLibrary, onPress: () => router.replace('/library') }}
          />
        </View>
      )}
      {opened.status === 'away' && (
        <>
          <View style={styles.header}>
            <IconButton icon="chevron-left" label={shared.common.back} onPress={goBack} />
            {deleteButton}
          </View>
          <DownloadPage book={opened.book} onReady={reload} />
        </>
      )}
      {opened.status === 'open' && (
        <OpenBookPage
          book={opened.book}
          contents={opened.contents}
          onBack={goBack}
          deleteButton={deleteButton}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  padded: { paddingHorizontal: spacing.l },
  header: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: spacing.xs },
});
