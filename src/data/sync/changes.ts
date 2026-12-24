import type {
  Changes,
  Episode,
  ListedEpisode,
  NewItem,
  News,
  SavedSentence,
  SavedWord,
  SharedItem,
  SharedPosition,
  Synced,
} from '../types';

export const KINDS: SharedItem['kind'][] = ['word', 'sentence', 'episode'];

export const NEVER_SYNCED: Synced = { revision: 0, items: [], sending: [], positions: {}, kinds: KINDS };

/** The same word may be saved twice with different meanings, notes or marks, but not twice with the same. */
export const wordItem = (word: SavedWord): NewItem => ({
  kind: 'word',
  id: word.id,
  same: [
    word.word,
    word.meaning,
    ...(word.notes ? [word.notes] : []),
    ...(word.marks ? [JSON.stringify(word.marks)] : []),
  ].join('\n'),
  value: word,
});

export const sentenceItem = (sentence: SavedSentence): NewItem => ({
  kind: 'sentence',
  id: sentence.id,
  same: [JSON.stringify(sentence.mark), sentence.notes ?? ''].join('\n'),
  value: sentence,
});

/** Where the user stopped changes all the time, so it travels on its own. */
export const episodeItem = ({
  hasTranscript: _,
  onDevice: __,
  ...episode
}: ListedEpisode): NewItem => ({
  kind: 'episode',
  id: episode.id,
  same: `${episode.feed}\n${episode.feedId}`,
  value: { ...episode, position: 0, listenedAt: 0 },
});

export const positionOf = ({ id, position, listenedAt }: Episode): SharedPosition => ({
  id,
  seconds: position,
  at: listenedAt,
});

/**
 * What happened on this device since the last sync. `notebook` are its words and sentences. `uploads` are new
 * episodes with a transcript.
 */
export function findChanges(
  synced: Synced,
  notebook: NewItem[],
  episodes: ListedEpisode[],
): { changes: Changes; uploads: ListedEpisode[] } {
  const shared = new Set(synced.items);
  const here = new Set([...notebook, ...episodes].map(({ id }) => id));
  return {
    changes: {
      since: knowsAllKinds(synced) ? synced.revision : 0,
      kinds: KINDS,
      added: notebook.filter(({ id }) => !shared.has(id)),
      removed: [...new Set([...synced.items, ...synced.sending])].filter((id) => !here.has(id)),
      positions: episodes
        .filter(({ id, listenedAt }) => shared.has(id) && listenedAt > (synced.positions[id] ?? 0))
        .map(positionOf),
    },
    uploads: episodes.filter(({ id, hasTranscript }) => hasTranscript && !shared.has(id)),
  };
}

/** Otherwise the server has kept something back, and has to tell everything again. */
const knowsAllKinds = ({ kinds = [] }: Synced) => KINDS.every((kind) => kinds.includes(kind));

/** The part of the news that this device does not have yet. `here` are the ids of what it has. */
export function newsFor(synced: Synced, here: string[], sent: Changes, news: News) {
  const known = new Set([...synced.items, ...synced.sending, ...here]);
  return {
    added: news.added.filter(({ id }) => !known.has(id)),
    removed: news.removed.filter((id) => known.has(id) && !sent.removed.includes(id)),
    positions: news.positions.filter(({ id, at }) => {
      const own = sent.positions.find((position) => position.id === id)?.at;
      return at > Math.max(own ?? 0, synced.positions[id] ?? 0);
    }),
  };
}

export function afterSync(synced: Synced, sent: Changes, news: News): Synced {
  const gone = new Set([...sent.removed, ...news.removed]);
  const items = [...synced.items, ...[...sent.added, ...news.added].map(({ id }) => id)];
  const places = [...sent.positions, ...news.positions].map(({ id, at }) => [id, at] as const);
  const positions = { ...synced.positions, ...Object.fromEntries(places) };
  gone.forEach((id) => delete positions[id]);
  return {
    revision: news.revision,
    items: [...new Set(items)].filter((id) => !gone.has(id)),
    sending: [],
    positions,
    kinds: KINDS,
  };
}
