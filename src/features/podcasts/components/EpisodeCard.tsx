import { useRouter } from 'expo-router';

import type { ListedEpisode } from '@/data';
import { strings } from '@/shared/strings';
import { AppText, Card } from '@/shared/ui';

import { describeEpisode } from '../model/format';

interface EpisodeCardProps {
  episode: ListedEpisode;
  /** Stands above the title. */
  heading?: string;
}

export function EpisodeCard({ episode, heading }: EpisodeCardProps) {
  const router = useRouter();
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
      <AppText color="textSecondary" numberOfLines={1}>
        {episode.podcast}
      </AppText>
      <AppText variant="caption" color="textSecondary">
        {[describeEpisode(episode), !episode.onDevice && strings.podcasts.away]
          .filter(Boolean)
          .join(' · ')}
      </AppText>
    </Card>
  );
}
