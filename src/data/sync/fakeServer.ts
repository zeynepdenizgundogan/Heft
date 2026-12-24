import {
  ServerError,
  type Changes,
  type NewItem,
  type News,
  type SharedNotebook,
  type SharedPosition,
  type Transcript,
} from '../types';

/** For tests: follows the rules of the notebook in `worker/`, in memory. */
export function fakeServer() {
  const items = new Map<string, { item: NewItem; gone: boolean; revision: number }>();
  const positions = new Map<string, SharedPosition & { revision: number }>();
  const uploaded = new Map<string, Transcript>();
  const state = { offline: false, full: false, revision: 0, requests: [] as Changes[] };
  const reach = () => {
    if (state.offline) throw new ServerError('offline');
  };
  const notebook: SharedNotebook = {
    async sync(_session, changes): Promise<News> {
      reach();
      state.requests.push(changes);
      const revision = ++state.revision;
      for (const id of changes.removed) {
        const entry = items.get(id);
        if (entry && !entry.gone) items.set(id, { ...entry, gone: true, revision });
        positions.delete(id);
        uploaded.delete(id);
      }
      for (const item of changes.added) {
        if (items.has(item.id)) continue;
        const twin = [...items.values()].some(
          (other) => !other.gone && other.item.kind === item.kind && other.item.same === item.same,
        );
        items.set(item.id, { item, gone: twin, revision });
      }
      for (const position of changes.positions) {
        if (position.at > (positions.get(position.id)?.at ?? 0)) {
          positions.set(position.id, { ...position, revision });
        }
      }
      const news = [...items.values()].filter(
        ({ item, revision }) => revision > changes.since && changes.kinds.includes(item.kind),
      );
      return {
        revision,
        added: news.filter(({ gone }) => !gone).map(({ item }) => item),
        removed: news.filter(({ gone }) => gone).map(({ item }) => item.id),
        positions: [...positions.values()].filter((entry) => entry.revision > changes.since),
      };
    },
    async upload(_session, id, transcript) {
      reach();
      if (state.full) throw new ServerError('full');
      uploaded.set(id, transcript);
    },
    async transcript(_session, id) {
      const transcript = uploaded.get(id);
      if (!transcript) throw new ServerError('gone');
      return transcript;
    },
  };
  return { notebook, state, uploaded };
}
