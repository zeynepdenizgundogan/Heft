/** The requests that keep the words, sentences and episodes the same on every device. */
import { filesOf, notebookOf, type Env } from './env';
import { KINDS, type Changes, type Item, type Position } from './notebook';
import { isFull, refuse } from './refuse';

const ID = /^[\w-]{1,64}$/;
const TRANSCRIPT = /^\/episodes\/([\w-]{1,64})\/transcript$/;
/** A row of the database holds at most 2 MB. */
const MAX_TRANSCRIPT = 2_000_000;

/** Whether this copy of the server has made sure that no audio from before is left. */
let audioIsGone = false;

export async function handleSync(request: Request, env: Env): Promise<Response> {
  const changes = await request.json().catch(() => null);
  if (!isChanges(changes)) return refuse(400, 'unknown');
  const notebook = notebookOf(env);
  await deleteOldAudio(env);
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

/** The server used to keep the audio too. This can go once every episode has been through it. */
async function deleteOldAudio(env: Env) {
  if (audioIsGone) return;
  try {
    const ids = await notebookOf(env).episodes();
    await Promise.all(ids.map((id) => filesOf(env, id).deleteAudio()));
    audioIsGone = true;
  } catch (error) {
    // Not worth stopping the sync. The next one tries again.
    console.error(error);
  }
}

export async function handleTranscript(path: string, request: Request, env: Env): Promise<Response> {
  const [, id] = TRANSCRIPT.exec(path) ?? [];
  if (!id) return refuse(404, 'unknown');
  const files = filesOf(env, id);
  if (request.method === 'POST') {
    const data = await request.arrayBuffer();
    if (data.byteLength > MAX_TRANSCRIPT) return refuse(400, 'unknown');
    return (await files.put(id, data)) ? Response.json({}) : refuse(507, 'full');
  }
  const data = await files.read();
  return data ? new Response(data) : refuse(404, 'gone');
}

function isChanges(value: unknown): value is Changes {
  const { since, kinds = [], added, removed, positions } = (value ?? {}) as Partial<Changes>;
  return (
    Number.isInteger(since) &&
    Array.isArray(kinds) &&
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
  KINDS.some((kind) => kind === item?.kind) &&
  typeof item?.same === 'string' &&
  typeof item.value === 'object' &&
  item.value !== null;

const isPosition = (position: Partial<Position> | null): boolean =>
  isId(position?.id) && Number.isFinite(position?.seconds) && Number.isFinite(position?.at);
