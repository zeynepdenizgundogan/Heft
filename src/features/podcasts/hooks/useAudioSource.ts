import { useCallback, useEffect } from 'react';

import { useData, type Episode } from '@/data';

import { explainListening } from '../model/explain';
import { useServerCall } from '@/features/account';

/** Where the sound comes from: the `file` on this device, or else a link to the podcast itself. */
export function useAudioSource(episode: Episode, file: string | null) {
  const { podcastAudio } = useData();
  const { state, run } = useServerCall<string>();

  const findLink = useCallback(
    () => void run((session, { signal }) => podcastAudio.link(session, episode, signal)),
    [run, podcastAudio, episode],
  );
  // At once, because iPhones let the sound start only right after a tap.
  useEffect(() => {
    if (file === null) findLink();
  }, [file, findLink]);

  return {
    uri: file ?? (state.status === 'done' ? state.value : null),
    problem: state.status === 'failed' ? explainListening(state.error) : null,
    /** Links stop working after some hours. Null when the file is here. */
    findLink: file === null ? findLink : null,
  };
}

export type AudioSource = ReturnType<typeof useAudioSource>;
