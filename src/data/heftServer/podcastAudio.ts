import type { PodcastAudio } from '../types';
import { SERVER, type Ask } from './ask';

/** The sound of an episode, which Heft's server passes on from the podcast's own address. */
export function createPodcastAudio(ask: Ask): PodcastAudio {
  const findPath: (...args: Parameters<PodcastAudio['link']>) => Promise<string> = async (
    { token },
    { feed, feedId },
    signal,
  ) => (await ask<{ path: string }>('/audio', { token, post: { feed, feedId }, signal })).path;
  return {
    link: async (...args) => SERVER + (await findPath(...args)),
    download: async (session, episode, signal) =>
      ask(await findPath(session, episode, signal), { as: 'arrayBuffer', signal }),
  };
}
