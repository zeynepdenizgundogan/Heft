import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useData, type Episode } from '@/data';
import { useAsyncError } from '@/shared/lib/useAsyncError';

/** The episodes on this device, newest first. Null while loading. Refreshed when the screen is shown. */
export function useEpisodes(): Episode[] | null {
  const { episodes: repository } = useData();
  const [episodes, setEpisodes] = useState<Episode[] | null>(null);
  const fail = useAsyncError();
  useFocusEffect(
    useCallback(() => {
      repository.list().then(setEpisodes).catch(fail);
    }, [repository, fail]),
  );
  return episodes;
}
