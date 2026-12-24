/** The requests about the owner's books. */
import { PIECE, type NewBook, type Place } from './bookshelf';
import { bookshelfOf, type Env } from './env';
import { isFull, refuse } from './refuse';

const BOOK = /^\/books\/([\w-]{1,64})(?:\/(\d{1,5}|glossary|delete))?$/;
const REFUSALS = { gone: 404, wrong: 400 };

export async function handleBooks(path: string, request: Request, env: Env): Promise<Response> {
  try {
    return await answer(path, request, env);
  } catch (error) {
    if (isFull(error)) return refuse(507, 'full');
    throw error;
  }
}

async function answer(path: string, request: Request, env: Env): Promise<Response> {
  const shelf = bookshelfOf(env);
  const post = request.method === 'POST';
  if (path === '/books' && post) {
    const body = await request.json<{ places?: unknown }>().catch(() => null);
    if (!isPlaces(body?.places)) return refuse(400, 'unknown');
    return Response.json(await shelf.list(body.places));
  }

  const [, id, part] = BOOK.exec(path) ?? [];
  if (!id) return refuse(404, 'unknown');
  if (part === 'delete' && post) {
    await shelf.delete(id);
    return Response.json({});
  }
  if (part === 'glossary' && !post) {
    const glossary = await shelf.glossary(id);
    return glossary ? new Response(glossary, { headers: { 'Content-Type': 'application/json' } }) : refuse(404, 'gone');
  }
  if (part === undefined && post) {
    const book = await request.json().catch(() => null);
    if (!isNewBook(book) || book.id !== id) return refuse(400, 'unknown');
    return (await shelf.start(book)) ? Response.json({}) : refuse(507, 'full');
  }
  if (!/^\d+$/.test(part ?? '')) return refuse(404, 'unknown');
  if (post) {
    const data = await request.arrayBuffer();
    if (data.byteLength > PIECE) return refuse(400, 'unknown');
    const result = await shelf.put(id, Number(part), data);
    return result === 'kept' ? Response.json({}) : refuse(REFUSALS[result], result === 'gone' ? 'gone' : 'unknown');
  }
  const piece = await shelf.piece(id, Number(part));
  return piece ? new Response(piece) : refuse(404, 'gone');
}

/** Every form of the German words with its base form and short meaning. Too large to read here, so it is passed on. */
export async function handleForms(env: Env): Promise<Response> {
  const { body } = await env.DICTIONARY.fetch('https://dictionary/forms/all.json');
  return new Response(body, { headers: { 'Content-Type': 'application/json' } });
}

const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && Number(value) >= 0;

function isNewBook(value: unknown): value is NewBook {
  const { id, title, pages, size, addedAt, glossary } = (value ?? {}) as Partial<NewBook>;
  return (
    typeof id === 'string' &&
    typeof title === 'string' &&
    isCount(pages) &&
    isCount(size) &&
    size > 0 &&
    isCount(addedAt) &&
    typeof glossary === 'object' &&
    glossary !== null
  );
}

const isPlaces = (value: unknown): value is Place[] =>
  Array.isArray(value) &&
  value.every(
    (place: Partial<Place> | null) => typeof place?.id === 'string' && isCount(place.page) && isCount(place.at),
  );
