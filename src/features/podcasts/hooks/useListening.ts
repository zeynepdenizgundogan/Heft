import { useCallback, useEffect, useMemo, useState } from 'react';

import { useData, type EpisodeAudio, type ListedEpisode, type Transcript } from '@/data';
import { tokenize, type Paragraph } from '@/features/reader';
import { useAsyncError } from '@/shared/lib/useAsyncError';

type Listening =
  | { status: 'loading' }
  | { status: 'missing' }
  /** Its transcript is still on Heft's server. */
  | { status: 'away'; episode: ListedEpisode }
  | { status: 'open'; episode: ListedEpisode; transcript: Transcript; audio: EpisodeAudio | null };

/** Opens an episode of the user's library. */
export function useListening(episodeId: string) {
  const { episodes, preferences } = useData();
  const [listening, setListening] = useState<Listening>({ status: 'loading' });
  const [visit, setVisit] = useState(0);
  const fail = useAsyncError();

  useEffect(() => {
    let left = false;
    let audio: EpisodeAudio | null = null;
    const load = async () => {
      const episode = (await episodes.list()).find(({ id }) => id === episodeId);
      const transcript = await episodes.transcript(episodeId);
      audio = await episodes.openAudio(episodeId);
      if (left) return audio?.close();
      if (!episode) return setListening({ status: 'missing' });
      if (!transcript) return setListening({ status: 'away', episode });
      setListening({ status: 'open', episode, transcript, audio });
      await preferences.set('lastEpisodeId', episodeId);
    };
    load().catch(fail);
    return () => {
      left = true;
      audio?.close();
    };
  }, [episodes, preferences, episodeId, visit, fail]);

  const transcript = listening.status === 'open' ? listening.transcript : null;
  const paragraphs: Paragraph[] = useMemo(
    () => transcript?.sentences.map(({ text }) => tokenize(text)) ?? [],
    [transcript],
  );

  const reload = useCallback(() => setVisit((count) => count + 1), []);
  return { listening, paragraphs, reload };
}
