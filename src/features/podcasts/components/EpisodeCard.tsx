import { useRouter } from 'expo-router';

import type { Episode } from '@/data';
import { AppText, Card } from '@/shared/ui';

import { describeEpisode } from '../model/format';

/** An episode on this device. `heading` stands above the title. */
export function EpisodeCard({ episode, heading }: { episode: Episode; heading?: string }) {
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
        {describeEpisode(episode)}
      </AppText>
    </Card>
  );
}
