import { useLocalSearchParams } from 'expo-router';

import { EpisodesScreen } from '@/features/podcasts';

export default function EpisodesRoute() {
  const { feed, title } = useLocalSearchParams<{ feed: string; title: string }>();
  return <EpisodesScreen key={feed} feed={feed} title={title} />;
}
