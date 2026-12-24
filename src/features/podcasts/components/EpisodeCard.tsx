import Feather from '@expo/vector-icons/Feather';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import type { ListedEpisode } from '@/data';
import { strings } from '@/shared/strings';
import { spacing, useTheme } from '@/shared/theme';
import { AppText, Card } from '@/shared/ui';

import { describeEpisode } from '../model/format';

interface EpisodeCardProps {
  episode: ListedEpisode;
  /** Stands above the title. Without it, the card is in a list below the podcast's name. */
  heading?: string;
}

export function EpisodeCard({ episode, heading }: EpisodeCardProps) {
  const router = useRouter();
  const theme = useTheme();
  return (
    <Card
      onPress={() =>
        router.push({ pathname: '/listen/[episodeId]', params: { episodeId: episode.id } })
      }>
      {heading && (
        <AppText variant="button" color="primary">
          {heading}
        </AppText>
      )}
      <AppText variant="heading" accessibilityLanguage="de">
        {episode.title}
      </AppText>
      {heading && (
        <AppText color="textSecondary" numberOfLines={1}>
          {episode.podcast}
        </AppText>
      )}
      <AppText variant="caption" color="textSecondary">
        {describeEpisode(episode)}
      </AppText>
      {episode.onDevice && (
        <View style={styles.onDevice}>
          <Feather name="check-circle" size={16} color={theme.primary} />
          <AppText variant="caption" color="textSecondary">
            {strings.podcasts.onDevice}
          </AppText>
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  onDevice: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
