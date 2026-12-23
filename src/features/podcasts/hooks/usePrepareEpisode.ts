import { useCallback, useState } from 'react';

import { useData, type Episode } from '@/data';

import { createEpisode, type PickedEpisode } from '../model/createEpisode';
import { useHelperCall } from './useHelperCall';

export const STEPS = ['audio', 'transcript', 'saving'] as const;
export type Step = (typeof STEPS)[number];

/** Gets the audio and transcript of an episode and keeps them on this device. */
export function usePrepareEpisode(picked: PickedEpisode, onReady: (episode: Episode) => void) {
  const { podcastHelper, episodes } = useData();
  const { state, run } = useHelperCall<Episode>();
  const [step, setStep] = useState<Step>('audio');

  const start = useCallback(
    () =>
      void run(async (session, options) => {
        const { feed, episode } = picked;
        setStep('audio');
        const audio = await podcastHelper.audio(session, feed, episode.id, options);
        setStep('transcript');
        const transcript = await podcastHelper.transcript(session, feed, episode.id, options);
        setStep('saving');
        const prepared = createEpisode(picked, Date.now());
        await episodes.add(prepared, transcript, audio);
        if (!options.signal?.aborted) onReady(prepared);
        return prepared;
      }),
    [run, picked, podcastHelper, episodes, onReady],
  );

  return { state, step, start };
}
