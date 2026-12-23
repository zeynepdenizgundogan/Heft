import { useData, useStored, type ListedEpisode } from '@/data';

/** The user's episodes, newest first. Null while loading. */
export function useEpisodes(): ListedEpisode[] | null {
  const { episodes } = useData();
  return useStored(episodes.list) ?? null;
}
