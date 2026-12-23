import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { strings } from '@/shared/strings';
import { spacing } from '@/shared/theme';
import { AppText, Button, Card, EmptyState, Screen, Snackbar } from '@/shared/ui';

import { useLibrary } from '../hooks/useLibrary';

export function LibraryScreen() {
  const router = useRouter();
  const texts = useLibrary();
  const [noticeVisible, setNoticeVisible] = useState(false);
  return (
    <Screen title={strings.tabs.library}>
      <FlatList
        data={texts}
        keyExtractor={({ item }) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item: { item, wordCount } }) => (
          <Card
            onPress={() =>
              router.push({ pathname: '/reader/[textId]', params: { textId: item.id } })
            }>
            <AppText variant="heading" accessibilityLanguage="de">
              {item.title}
            </AppText>
            <AppText color="textSecondary">
              {strings.library.details(item.level, wordCount)}
            </AppText>
            <AppText variant="caption" color="textSecondary">
              {strings.library.source(item.source)}
            </AppText>
          </Card>
        )}
        ListEmptyComponent={
          <EmptyState title={strings.library.empty} hint={strings.library.emptyHint} />
        }
        ListFooterComponent={
          <View style={styles.addFile}>
            <Button
              kind="quiet"
              label={strings.library.addFile}
              onPress={() => setNoticeVisible(true)}
            />
          </View>
        }
      />
      {noticeVisible && (
        <Snackbar
          message={strings.library.addFileLater}
          onDismiss={() => setNoticeVisible(false)}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: spacing.l, paddingBottom: spacing.xl, gap: spacing.m },
  addFile: { paddingTop: spacing.s },
});
