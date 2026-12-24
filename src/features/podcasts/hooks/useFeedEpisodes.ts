import { useCallback, useEffect } from 'react';

import { useData, type FeedEpisode } from '@/data';

import { useServerCall } from '@/features/account';

/** All episodes of a podcast, from the internet. */
export function useFeedEpisodes(feed: string) {
  const { podcastHelper } = useData();
  const { state, run } = useServerCall<FeedEpisode[]>();
  const load = useCallback(
    () => void run((session, options) => podcastHelper.episodes(session, feed, options)),
    [run, podcastHelper, feed],
  );
  useEffect(load, [load]);
  return { state, load };
}
