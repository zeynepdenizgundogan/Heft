import { useRouter } from 'expo-router';
import { useState } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';

import { DownloadableEpisode, groupByPodcast, useEpisodes } from '@/features/podcasts';
import { ServerFull } from '@/features/sync';
import { strings } from '@/shared/strings';
import { spacing } from '@/shared/theme';
import { AppText, Button, EmptyState, Screen, Snackbar } from '@/shared/ui';

import { useLibrary } from '../hooks/useLibrary';
import { TextCard } from './TextCard';

export function LibraryScreen() {
  const router = useRouter();
  const texts = useLibrary();
  const episodes = useEpisodes();
  const [noticeVisible, setNoticeVisible] = useState(false);
  return (
    <Screen title={strings.tabs.library}>
      <SectionList
        sections={groupByPodcast(episodes ?? [])}
        keyExtractor={({ id }) => id}
        contentContainerStyle={styles.list}
        stickySectionHeadersEnabled={false}
        renderSectionHeader={({ section }) => (
          <AppText variant="button" accessibilityRole="header" style={styles.podcast}>
            {section.podcast}
          </AppText>
        )}
        renderItem={({ item }) => <DownloadableEpisode episode={item} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <AppText variant="heading" accessibilityRole="header">
              {strings.library.texts}
            </AppText>
            {texts.length === 0 && (
              <EmptyState title={strings.library.empty} hint={strings.library.emptyHint} />
            )}
            {texts.map(({ item, wordCount }) => (
              <TextCard key={item.id} item={item} wordCount={wordCount} />
            ))}
            <Button
              kind="quiet"
              label={strings.library.addFile}
              onPress={() => setNoticeVisible(true)}
            />
            <AppText variant="heading" accessibilityRole="header" style={styles.podcasts}>
              {strings.library.podcasts}
            </AppText>
            <ServerFull />
          </View>
        }
        ListEmptyComponent={
          episodes ? (
            <EmptyState title={strings.library.noPodcasts} hint={strings.library.noPodcastsHint} />
          ) : undefined
        }
        ListFooterComponent={
          <Button
            kind="quiet"
            label={strings.library.findPodcast}
            onPress={() => router.push('/podcasts')}
          />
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
  header: { gap: spacing.m },
  podcasts: { paddingTop: spacing.xl },
  podcast: { paddingTop: spacing.m },
});
