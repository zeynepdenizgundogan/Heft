import { useData, type Podcast } from '@/data';

import { useHelperCall } from './useHelperCall';

/** Finds podcasts by name. */
export function usePodcastSearch() {
  const { podcastHelper } = useData();
  const { state, run } = useHelperCall<Podcast[]>();
  const search = (name: string) =>
    void run((access, options) => podcastHelper.find(access, name, options));
  return { state, search };
}
