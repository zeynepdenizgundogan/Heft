import type { Repositories } from '../types';

/**
 * When two devices prepared the same episode, the server keeps only the first. This gives what we
 * have and our place to that one. Resolves to false when `id` has no twin among the `shared` episodes.
 */
export async function moveToTwin(
  { episodes, preferences }: Repositories,
  id: string,
  shared: string[],
): Promise<boolean> {
  const listed = await episodes.list();
  const own = listed.find((episode) => episode.id === id);
  const twin = listed.find(
    (episode) =>
      episode.id !== id &&
      episode.feed === own?.feed &&
      episode.feedId === own.feedId &&
      shared.includes(episode.id),
  );
  if (!own || !twin) return false;

  const transcript = await episodes.transcript(id);
  const audio = await episodes.audio(id);
  if (!twin.hasTranscript && transcript) await episodes.addTranscript(twin.id, transcript);
  if (!twin.onDevice && audio) await episodes.addAudio(twin.id, audio);
  if (own.listenedAt) await episodes.setPosition(twin.id, own.position, own.listenedAt);
  const { lastEpisodeId } = await preferences.load();
  if (lastEpisodeId === id) await preferences.set('lastEpisodeId', twin.id);
  await episodes.remove(id);
  return true;
}
