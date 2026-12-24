import { useState } from 'react';

import { useData } from '@/data';
import { useAsyncError } from '@/shared/lib/useAsyncError';

/** Deleting an episode everywhere, or only its audio from this device. */
export function useDeleteEpisode(episodeId: string, onDeleted: () => void) {
  const { episodes } = useData();
  const [deleting, setDeleting] = useState(false);
  const fail = useAsyncError();

  const run = (remove: (id: string) => Promise<void>) => {
    setDeleting(true);
    remove(episodeId).then(onDeleted).catch(fail);
  };

  return {
    deleting,
    removeDownload: () => run(episodes.removeAudio),
    removeEverywhere: () => run(episodes.remove),
  };
}
