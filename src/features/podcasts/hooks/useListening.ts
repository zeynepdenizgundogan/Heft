import { useEffect, useMemo, useState } from 'react';

import { useData, type Episode, type EpisodeAudio, type Transcript } from '@/data';
import { tokenize, type Paragraph } from '@/features/reader';
import { useAsyncError } from '@/shared/lib/useAsyncError';

interface OpenEpisode {
  episode: Episode;
  transcript: Transcript;
  audio: EpisodeAudio;
}

/** Opens an episode from this device. Undefined while loading, null when it is not there. */
export function useListening(episodeId: string) {
  const { episodes, preferences } = useData();
  const [open, setOpen] = useState<OpenEpisode | null>();
  const fail = useAsyncError();

  useEffect(() => {
    let left = false;
    let audio: EpisodeAudio | null = null;
    const load = async () => {
      const episode = (await episodes.list()).find(({ id }) => id === episodeId);
      const transcript = await episodes.transcript(episodeId);
      audio = await episodes.openAudio(episodeId);
      if (left) return audio?.close();
      if (!episode || !transcript || !audio) return setOpen(null);
      setOpen({ episode, transcript, audio });
      await preferences.set('lastEpisodeId', episodeId);
    };
    load().catch(fail);
    return () => {
      left = true;
      audio?.close();
    };
  }, [episodes, preferences, episodeId, fail]);

  const paragraphs: Paragraph[] = useMemo(
    () => open?.transcript.sentences.map(({ text }) => tokenize(text)) ?? [],
    [open],
  );

  const [removing, setRemoving] = useState(false);
  const remove = (onRemoved: () => void) => {
    setRemoving(true);
    episodes.remove(episodeId).then(onRemoved).catch(fail);
  };

  return { open, paragraphs, remove, removing };
}
