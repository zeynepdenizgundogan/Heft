/** Heft's server: the owner's account, their words, sentences, episodes and books, and the way to the podcast helper. */
import type { Credentials, SignIn } from './account';
import { handleAudio, handleAudioLink } from './audio';
import { handleBooks, handleForms } from './books';
import { handleWords } from './dictionary';
import type { Env } from './env';
import { handleSync, handleTranscript } from './library';
import { askPodcastHelper } from './podcastHelper';
import { refuse } from './refuse';
import { handleSite, isForSite } from './site';

export { Account } from './account';
export { Bookshelf } from './bookshelf';
export { EpisodeFiles } from './episodeFiles';
export { Notebook } from './notebook';

const STATUS = { closed: 403, notOwner: 403, weak: 400, wrong: 401, wait: 429 };

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const answer = request.method === 'OPTIONS' ? new Response(null) : await handle(request, env);
    const headers = new Headers(answer.headers);
    const origin = request.headers.get('Origin') ?? '';
    if (env.ORIGINS.split(' ').includes(origin)) {
      headers.set('Access-Control-Allow-Origin', origin);
      headers.set('Access-Control-Allow-Headers', 'authorization,content-type');
      headers.set('Access-Control-Max-Age', '86400');
    }
    headers.set('Vary', 'Origin');
    headers.set('Cache-Control', 'no-store');
    return new Response(answer.body, { status: answer.status, headers });
  },
} satisfies ExportedHandler<Env>;

async function handle(request: Request, env: Env): Promise<Response> {
  if (isForSite(request, env)) return handleSite(request, env);
  if (!env.OWNER_EMAIL || !env.HF_TOKEN) return refuse(503, 'notSetUp');
  const account = env.ACCOUNT.get(env.ACCOUNT.idFromName('owner'));
  const url = new URL(request.url);
  const { pathname } = url;

  if (request.method === 'POST' && (pathname === '/signup' || pathname === '/login')) {
    const credentials = await readCredentials(request);
    if (!credentials) return refuse(400, 'unknown');
    const visitor = request.headers.get('CF-Connecting-IP') ?? '';
    return pathname === '/signup'
      ? answer(await account.signUp(credentials, visitor))
      : answer(await account.logIn(credentials, visitor));
  }

  // The link itself is the permission.
  if (request.method === 'GET' && pathname.startsWith('/audio/')) return handleAudio(url, request, env);

  const token = /^Bearer (\w+)$/.exec(request.headers.get('Authorization') ?? '')?.[1];
  if (!token || !(await account.isSignedIn(token))) return refuse(401, 'signedOut');
  if (request.method === 'POST' && pathname === '/logout') {
    await account.logOut(token);
    return Response.json({});
  }
  if (pathname.startsWith('/podcast/')) {
    return askPodcastHelper(pathname.slice('/podcast'.length), request, env.HF_TOKEN);
  }
  if (request.method === 'POST' && pathname === '/audio') return handleAudioLink(request, env);
  if (request.method === 'POST' && pathname === '/sync') return handleSync(request, env);
  if (request.method === 'POST' && pathname === '/words') return handleWords(request, env);
  if (request.method === 'GET' && pathname === '/forms') return handleForms(env);
  if (/^\/books(\/|$)/.test(pathname)) return handleBooks(pathname, request, env);
  if (pathname.startsWith('/episodes/')) return handleTranscript(pathname, request, env);
  return refuse(404, 'unknown');
}

function answer(result: SignIn): Response {
  return 'token' in result ? Response.json(result) : refuse(STATUS[result.problem], result.problem);
}

async function readCredentials(request: Request): Promise<Credentials | null> {
  const body = await request.json<Partial<Credentials>>().catch(() => null);
  if (typeof body?.email !== 'string' || typeof body.password !== 'string') return null;
  return { email: body.email, password: body.password, stay: body.stay === true };
}
