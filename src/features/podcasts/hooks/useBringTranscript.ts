import { useCallback, useEffect } from 'react';

import { useData, type ListedEpisode } from '@/data';

import { useServerCall } from '@/features/account';

/** Gets the transcript of an episode from Heft's server, when it was opened before the sync did. */
export function useBringTranscript(episode: ListedEpisode, onReady: () => void) {
  const { notebook, episodes } = useData();
  const { state, run } = useServerCall<void>();

  const start = useCallback(
    () =>
      void run(async (session, { signal }) => {
        const transcript = await notebook.transcript(session, episode.id, signal);
        await episodes.addTranscript(episode.id, transcript);
        if (!signal?.aborted) onReady();
      }),
    [run, notebook, episodes, episode, onReady],
  );
  useEffect(start, [start]);

  return { state, start };
}
