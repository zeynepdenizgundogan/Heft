/** The requests that keep the words and episodes the same on every device. */
import { filesOf, notebookOf, type Env } from './env';
import type { Changes, Item, Position } from './notebook';
import { isFull, refuse } from './refuse';

const ID = /^[\w-]{1,64}$/;
const FILE = /^\/episodes\/([\w-]{1,64})\/(transcript|\d{1,3})$/;
const MAX_FILE = 2_000_000;

export async function handleSync(request: Request, env: Env): Promise<Response> {
  const changes = await request.json().catch(() => null);
  if (!isChanges(changes)) return refuse(400, 'unknown');
  const notebook = notebookOf(env);
  const clear = (ids: string[]) => Promise.all(ids.map((id) => filesOf(env, id).clear()));
  // The files go first: on a full server that makes the room to write down the rest. When something
  // fails after this, the device sends the removal again.
  await clear(await notebook.episodesAmong(changes.removed));
  try {
    const { news, refused } = await notebook.sync(changes);
    await clear(refused);
    return Response.json(news);
  } catch (error) {
    if (isFull(error)) return refuse(507, 'full');
    throw error;
  }
}

export async function handleEpisodeFile(path: string, request: Request, env: Env): Promise<Response> {
  const [, id, name] = FILE.exec(path) ?? [];
  if (!id || !name) return refuse(404, 'unknown');
  const files = filesOf(env, id);
  if (request.method === 'POST') {
    const data = await request.arrayBuffer();
    if (data.byteLength > MAX_FILE) return refuse(400, 'unknown');
    return (await files.put(id, name, data)) ? Response.json({}) : refuse(507, 'full');
  }
  const data = await files.read(name);
  return data ? new Response(data) : refuse(404, 'gone');
}

function isChanges(value: unknown): value is Changes {
  const { since, added, removed, positions } = (value ?? {}) as Partial<Changes>;
  return (
    Number.isInteger(since) &&
    Array.isArray(added) &&
    added.every(isItem) &&
    Array.isArray(removed) &&
    removed.every(isId) &&
    Array.isArray(positions) &&
    positions.every(isPosition)
  );
}

const isId = (value: unknown): value is string => typeof value === 'string' && ID.test(value);

const isItem = (item: Partial<Item> | null): boolean =>
  isId(item?.id) &&
  (item?.kind === 'word' || item?.kind === 'episode') &&
  typeof item.same === 'string' &&
  typeof item.value === 'object' &&
  item.value !== null;

const isPosition = (position: Partial<Position> | null): boolean =>
  isId(position?.id) && Number.isFinite(position?.seconds) && Number.isFinite(position?.at);
