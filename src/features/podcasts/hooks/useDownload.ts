import { useData, type ListedEpisode } from '@/data';

import { useServerCall } from '@/features/account';

/** Keeps the audio of an episode on this device, for listening without internet. */
export function useDownload(episode: ListedEpisode) {
  const { podcastAudio, episodes } = useData();
  const { state, run } = useServerCall<void>();
  const download = () =>
    void run(async (session, { signal }) => {
      const audio = await podcastAudio.download(session, episode, signal);
      if (!signal?.aborted) await episodes.addAudio(episode.id, audio);
    });
  return { state, download };
}
