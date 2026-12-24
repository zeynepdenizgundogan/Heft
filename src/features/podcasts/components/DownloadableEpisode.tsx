import { ActivityIndicator, StyleSheet, View } from 'react-native';

import type { ListedEpisode } from '@/data';
import { useAnnouncement } from '@/shared/lib/useAnnouncement';
import { strings } from '@/shared/strings';
import { spacing, TOUCH_TARGET, useTheme } from '@/shared/theme';
import { AppText, IconButton } from '@/shared/ui';

import { useDownload } from '../hooks/useDownload';
import { explain } from '../model/explain';
import { EpisodeCard } from './EpisodeCard';

/** An episode in the library, with a button that keeps its audio on this device. */
export function DownloadableEpisode({ episode }: { episode: ListedEpisode }) {
  const theme = useTheme();
  const { state, download } = useDownload(episode);
  const problem = state.status === 'failed' ? explain(state.error) : null;
  useAnnouncement(problem);
  return (
    <View style={styles.episode}>
      <View style={styles.row}>
        <View style={styles.card}>
          <EpisodeCard episode={episode} />
        </View>
        {!episode.onDevice &&
          (state.status === 'busy' ? (
            <ActivityIndicator
              accessibilityLabel={strings.podcasts.downloading(episode.title)}
              color={theme.primary}
              style={styles.busy}
            />
          ) : (
            <IconButton
              icon="download"
              label={strings.podcasts.download(episode.title)}
              color="primary"
              onPress={download}
            />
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
  episode: { gap: spacing.s },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.s },
  card: { flex: 1 },
  busy: { width: TOUCH_TARGET, height: TOUCH_TARGET },
});
