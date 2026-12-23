import { useLocalSearchParams } from 'expo-router';

import { ListenScreen } from '@/features/podcasts';

export default function ListenRoute() {
  const { episodeId } = useLocalSearchParams<{ episodeId: string }>();
  return <ListenScreen key={episodeId} episodeId={episodeId} />;
}
