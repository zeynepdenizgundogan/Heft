/** One group for each podcast, in the order of its first episode. */
export function groupByPodcast<E extends { feed: string; podcast: string }>(episodes: E[]) {
  const groups = new Map<string, { podcast: string; data: E[] }>();
  for (const episode of episodes) {
    const group = groups.get(episode.feed) ?? { podcast: episode.podcast, data: [] };
    group.data.push(episode);
    groups.set(episode.feed, group);
  }
  return [...groups.values()];
}
