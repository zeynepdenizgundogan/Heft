import {
  ServerError,
  type Changes,
  type ListedEpisode,
  type Repositories,
  type Session,
  type SharedNotebook,
} from '../types';
import {
  afterSync,
  episodeItem,
  findChanges,
  NEVER_SYNCED,
  newsFor,
  positionOf,
} from './changes';

export interface SyncResult {
  /** Whether other devices have changed something here. */
  changed: boolean;
  /** Heft's server has no room for more episodes. The new ones stay on this device only. */
  full: boolean;
}

export type Sync = (session: Session, signal?: AbortSignal) => Promise<SyncResult>;

/** Makes this device and Heft's server the same. Throws a `ServerError`, and can always be repeated. */
export function createSync(repositories: Repositories, notebook: SharedNotebook): Sync {
  const { words, episodes, preferences } = repositories;

  return async (session, signal) => {
    // This comes before the lists. The other way round, something that arrives in between, in
    // another tab, would look as if it had been deleted here.
    let synced = (await preferences.load()).synced ?? NEVER_SYNCED;
    const listed = await episodes.list();
    const { changes, uploads } = findChanges(synced, await words.list(), listed);
    let changed = false;

    const exchange = async (sent: Changes) => {
      const news = await notebook.sync(session, sent, signal);
      const { added, removed, positions } = newsFor(synced, sent, news);
      for (const id of removed) {
        await words.remove(id);
        await episodes.remove(id);
      }
      for (const item of added) {
        await (item.kind === 'word' ? words.put(item.value) : episodes.put(item.value));
      }
      for (const { id, seconds, at } of positions) await episodes.setPosition(id, seconds, at);
      const latest = lastListened(listed, positions);
      if (latest) await preferences.set('lastEpisodeId', latest);
      synced = afterSync(synced, sent, news);
      await preferences.set('synced', synced);
      if (added.length + removed.length + positions.length > 0) changed = true;
    };

    await exchange(changes);
    try {
      for (const episode of uploads) {
        const transcript = await episodes.transcript(episode.id);
        const audio = await episodes.audio(episode.id);
        // It may have been deleted meanwhile.
        if (!transcript || !audio) continue;
        await notebook.upload(session, episode.id, { transcript, audio }, signal);
        await exchange({
          since: synced.revision,
          added: [episodeItem(episode)],
          removed: [],
          positions: episode.listenedAt ? [positionOf(episode)] : [],
        });
      }
    } catch (error) {
      if (error instanceof ServerError && error.problem === 'full') return { changed, full: true };
      throw error;
    }
    return { changed, full: false };
  };
}

/** The episode another device listened to after everything that was listened to here. */
function lastListened(here: ListedEpisode[], positions: Changes['positions']): string | null {
  const newest = Math.max(0, ...here.map(({ listenedAt }) => listenedAt));
  const [latest] = positions.filter(({ at }) => at > newest).sort((a, b) => b.at - a.at);
  return latest?.id ?? null;
}
