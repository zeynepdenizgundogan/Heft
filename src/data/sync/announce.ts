import type { Repositories } from '../types';

/** Who changed something: the user on this device, or another device through Heft's server. */
type Origin = 'here' | 'elsewhere';
type Listener = (origin: Origin) => void;

export interface Announcer {
  tell: Listener;
  /** Returns a function that stops listening. */
  listen: (listener: Listener) => () => void;
}

export function createAnnouncer(): Announcer {
  const listeners = new Set<Listener>();
  return {
    tell: (origin) => listeners.forEach((listener) => listener(origin)),
    listen(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

/** Tells about every change the user makes, except the place in an episode: that moves all the time. */
export function announceChanges(repositories: Repositories, { tell }: Announcer): Repositories {
  const { words, sentences, episodes } = repositories;
  const announced =
    <A extends unknown[]>(change: (...args: A) => Promise<void>) =>
    async (...args: A) => {
      await change(...args);
      tell('here');
    };
  return {
    ...repositories,
    words: { ...words, put: announced(words.put), remove: announced(words.remove) },
    sentences: { ...sentences, put: announced(sentences.put), remove: announced(sentences.remove) },
    episodes: {
      ...episodes,
      add: announced(episodes.add),
      addTranscript: announced(episodes.addTranscript),
      addAudio: announced(episodes.addAudio),
      removeAudio: announced(episodes.removeAudio),
      remove: announced(episodes.remove),
    },
  };
}
