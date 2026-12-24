import { useData, type Podcast } from '@/data';

import { useServerCall } from '@/features/account';

/** Finds podcasts by name. */
export function usePodcastSearch() {
  const { podcastHelper } = useData();
  const { state, run } = useServerCall<Podcast[]>();
  const search = (name: string) =>
    void run((session, options) => podcastHelper.find(session, name, options));
  return { state, search };
}
