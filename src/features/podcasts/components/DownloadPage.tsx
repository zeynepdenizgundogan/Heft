import { StyleSheet, View } from 'react-native';

import type { ListedEpisode } from '@/data';
import { strings } from '@/shared/strings';
import { spacing } from '@/shared/theme';
import { AppText, IconButton } from '@/shared/ui';

import { useDownload } from '../hooks/useDownload';
import { describeEpisode } from '../model/format';
import { CallStatus } from './CallStatus';
import { DeleteButton } from './DeleteButton';

interface DownloadPageProps {
  episode: ListedEpisode;
  onReady: () => void;
  onBack: () => void;
}

/** An episode that another device has prepared, while it comes to this one. */
export function DownloadPage({ episode, onReady, onBack }: DownloadPageProps) {
  const { state, share, start } = useDownload(episode, onReady);
  return (
    <>
      <View style={styles.header}>
        <IconButton icon="chevron-left" label={strings.common.back} onPress={onBack} />
        <DeleteButton episode={episode} onDeleted={onBack} />
      </View>
      <View style={styles.content}>
        <AppText variant="title" accessibilityRole="header" accessibilityLanguage="de">
          {episode.title}
        </AppText>
        <AppText variant="caption" color="textSecondary">
          {describeEpisode(episode)}
        </AppText>
        {state.status === 'busy' && (
          <AppText color="textSecondary">
            {strings.listen.downloading(Math.round(share * 100))}
          </AppText>
        )}
        <CallStatus state={state} onRetry={start} quiet />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xs,
  },
  content: { gap: spacing.s, padding: spacing.l, paddingTop: spacing.s },
});
