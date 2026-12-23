import { useCallback } from 'react';

import { useData, useStored, type ListedEpisode } from '@/data';

/** The episode to go on listening to. Undefined while loading, null when there is none. */
export function useLastEpisode(): ListedEpisode | null | undefined {
  const { episodes, preferences } = useData();
  return useStored(
    useCallback(async () => {
      const [all, { lastEpisodeId }] = await Promise.all([episodes.list(), preferences.load()]);
      return all.find((episode) => episode.id === lastEpisodeId) ?? null;
    }, [episodes, preferences]),
  );
}
