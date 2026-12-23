import type { Episode, FeedEpisode } from '@/data';

export interface PickedEpisode {
  podcast: string;
  feed: string;
  episode: FeedEpisode;
}

/** Podcasts belong to their makers, so an episode is always personal. */
export function createEpisode({ podcast, feed, episode }: PickedEpisode, now: number): Episode {
  return {
    id: `${now}-${Math.random().toString(36).slice(2, 10)}`,
    title: episode.title,
    podcast,
    date: episode.date,
    seconds: episode.seconds,
    feed,
    feedId: episode.id,
    addedAt: now,
    position: 0,
    listenedAt: 0,
    source: feed,
    license: 'All rights reserved',
    visibility: 'personal',
  };
}
