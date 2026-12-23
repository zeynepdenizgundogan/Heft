import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useData, type Episode } from '@/data';
import { useAsyncError } from '@/shared/lib/useAsyncError';

/** The episode to go on listening to. Undefined while loading, null when there is none. */
export function useLastEpisode(): Episode | null | undefined {
  const { episodes, preferences } = useData();
  const [last, setLast] = useState<Episode | null>();
  const fail = useAsyncError();
  useFocusEffect(
    useCallback(() => {
      Promise.all([episodes.list(), preferences.load()])
        .then(([all, { lastEpisodeId }]) =>
          setLast(all.find((episode) => episode.id === lastEpisodeId) ?? null),
        )
        .catch(fail);
    }, [episodes, preferences, fail]),
  );
  return last;
}
