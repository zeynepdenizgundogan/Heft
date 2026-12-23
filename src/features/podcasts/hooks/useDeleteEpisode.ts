import { useEffect, useState } from 'react';

import { useData } from '@/data';
import { useAsyncError } from '@/shared/lib/useAsyncError';

/** Deleting an episode, here or everywhere. */
export function useDeleteEpisode(episodeId: string, onDeleted: () => void) {
  const { episodes, preferences } = useData();
  /** Whether Heft's server has it too. Undefined while loading. */
  const [shared, setShared] = useState<boolean>();
  const [deleting, setDeleting] = useState(false);
  const fail = useAsyncError();

  useEffect(() => {
    preferences
      .load()
      .then(({ synced }) => setShared(synced?.items.includes(episodeId) ?? false))
      .catch(fail);
  }, [preferences, episodeId, fail]);

  const run = (remove: (id: string) => Promise<void>) => {
    setDeleting(true);
    remove(episodeId).then(onDeleted).catch(fail);
  };

  return {
    shared,
    deleting,
    removeHere: () => run(episodes.removeFiles),
    removeEverywhere: () => run(episodes.remove),
  };
}
