import {
  ServerError,
  type Changes,
  type ListedEpisode,
  type Repositories,
  type Session,
  type SharedItem,
  type SharedNotebook,
} from '../types';
import {
  afterSync, episodeItem, findChanges, KINDS, NEVER_SYNCED, newsFor, positionOf, sentenceItem, wordItem,
} from './changes';
import { moveToTwin } from './moveToTwin';

interface SyncOptions {
  signal?: AbortSignal;
  /** Called each time other devices have changed something here. */
  onNews?: () => void;
}

/** `full`: Heft's server has no room. What is new stays on this device only. */
export type SyncResult = { full: boolean };

export type Sync = (session: Session, options?: SyncOptions) => Promise<SyncResult>;

/** Makes this device and Heft's server the same. Throws a `ServerError`, and can always be repeated. */
export function createSync(repositories: Repositories, notebook: SharedNotebook): Sync {
  const { words, sentences, episodes, preferences } = repositories;

  return async (session, { signal, onNews } = {}) => {
    // This comes before the lists. The other way round, something that arrives in between, in
    // another tab, would look as if it had been deleted here.
    let synced = (await preferences.load()).synced ?? NEVER_SYNCED;
    const listed = await episodes.list();
    const saved = [
      ...(await words.list()).map(wordItem),
      ...(await sentences.list()).map(sentenceItem),
    ];
    const here = [...saved, ...listed].map(({ id }) => id);
    const { changes, uploads } = findChanges(synced, saved, listed);

    const keep = (item: SharedItem): Promise<void> => {
      switch (item.kind) {
        case 'word':
          return words.put(item.value);
        case 'sentence':
          return sentences.put(item.value);
        case 'episode':
          return episodes.put(item.value);
      }
    };

    const exchange = async (sent: Changes) => {
      const sending = sent.added.map(({ id }) => id);
      if (sending.length > 0) {
        // If the answer gets lost, the server may have these all the same.
        synced = { ...synced, sending: [...new Set([...synced.sending, ...sending])] };
        await preferences.set('synced', synced);
      }
      const news = await notebook.sync(session, sent, signal);
      const { added, removed, positions } = newsFor(synced, here, sent, news);
      const next = afterSync(synced, sent, news);
      for (const item of added) {
        await keep(item);
      }
      for (const id of removed) {
        if (sending.includes(id) && (await moveToTwin(repositories, id, next.items))) continue;
        await words.remove(id);
        await sentences.remove(id);
        await episodes.remove(id);
      }
      for (const { id, seconds, at } of positions) await episodes.setPosition(id, seconds, at);
      const latest = lastListened(listed, positions);
      if (latest) await preferences.set('lastEpisodeId', latest);
      synced = next;
      await preferences.set('synced', synced);
      if (added.length + removed.length + positions.length > 0) onNews?.();
    };

    /** So that every episode can be read without internet. Its audio comes only when asked for. */
    const bringTranscripts = async () => {
      for (const { id, hasTranscript } of await episodes.list()) {
        if (hasTranscript || !synced.items.includes(id)) continue;
        try {
          await episodes.addTranscript(id, await notebook.transcript(session, id, signal));
        } catch (error) {
          // One that got lost must not hold up the others.
          if (error instanceof ServerError && error.problem === 'gone') continue;
          throw error;
        }
        onNews?.();
      }
    };

    let full = false;
    try {
      await exchange(changes);
      for (const episode of uploads) {
        // The server got it last time, but its answer was lost.
        if (synced.items.includes(episode.id)) continue;
        if (await moveToTwin(repositories, episode.id, synced.items)) {
          onNews?.();
          continue;
        }
        const transcript = await episodes.transcript(episode.id);
        // It may have been deleted meanwhile.
        if (!transcript) continue;
        await notebook.upload(session, episode.id, transcript, signal);
        await exchange({
          since: synced.revision,
          kinds: KINDS,
          added: [episodeItem(episode)],
          removed: [],
          positions: episode.listenedAt ? [positionOf(episode)] : [],
        });
      }
    } catch (error) {
      if (!(error instanceof ServerError && error.problem === 'full')) throw error;
      full = true;
    }
    await bringTranscripts();
    return { full };
  };
}

/** The episode another device listened to after everything that was listened to here. */
function lastListened(here: ListedEpisode[], positions: Changes['positions']): string | null {
  const newest = Math.max(0, ...here.map(({ listenedAt }) => listenedAt));
  const [latest] = positions.filter(({ at }) => at > newest).sort((a, b) => b.at - a.at);
  return latest?.id ?? null;
}
