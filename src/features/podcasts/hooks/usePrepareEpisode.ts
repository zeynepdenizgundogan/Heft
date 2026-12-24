import { useCallback, useState } from 'react';

import { useData, type Episode } from '@/data';

import { createEpisode, type PickedEpisode } from '../model/createEpisode';
import { useServerCall } from '@/features/account';

export const STEPS = ['audio', 'transcript', 'saving'] as const;
export type Step = (typeof STEPS)[number];

/** Has the transcript of an episode written and keeps it on this device. */
export function usePrepareEpisode(picked: PickedEpisode, onReady: (episode: Episode) => void) {
  const { podcastHelper, episodes } = useData();
  const { state, run } = useServerCall<Episode>();
  const [step, setStep] = useState<Step>('audio');

  const start = useCallback(
    () =>
      void run(async (session, options) => {
        const { feed, episode } = picked;
        setStep('audio');
        await podcastHelper.fetchAudio(session, feed, episode.id, options);
        setStep('transcript');
        const transcript = await podcastHelper.transcript(session, feed, episode.id, options);
        setStep('saving');
        const prepared = createEpisode(picked, Date.now());
        await episodes.add(prepared, transcript);
        if (!options.signal?.aborted) onReady(prepared);
        return prepared;
      }),
    [run, picked, podcastHelper, episodes, onReady],
  );

  return { state, step, start };
}
