import { useCallback, useEffect } from 'react';

import { useData, type FeedEpisode } from '@/data';

import { useHelperCall } from './useHelperCall';

/** All episodes of a podcast, from the internet. */
export function useFeedEpisodes(feed: string) {
  const { podcastHelper } = useData();
  const { state, run } = useHelperCall<FeedEpisode[]>();
  const load = useCallback(
    () => void run((access, options) => podcastHelper.episodes(access, feed, options)),
    [run, podcastHelper, feed],
  );
  useEffect(load, [load]);
  return { state, load };
}
