import { useCallback, useEffect, useState } from 'react';

import { useData, type ListedEpisode } from '@/data';

import { useHelperCall } from './useHelperCall';

/** Brings the audio and transcript of an episode from Heft's server to this device. */
export function useDownload(episode: ListedEpisode, onReady: () => void) {
  const { notebook, episodes } = useData();
  const { state, run } = useHelperCall<void>();
  const [share, setShare] = useState(0);

  const start = useCallback(
    () =>
      void run(async (session, { signal }) => {
        setShare(0);
        const files = await notebook.download(session, episode.id, { signal, onProgress: setShare });
        await episodes.add(episode, files.transcript, files.audio);
        if (!signal?.aborted) onReady();
      }),
    [run, notebook, episodes, episode, onReady],
  );
  useEffect(start, [start]);

  return { state, share, start };
}
