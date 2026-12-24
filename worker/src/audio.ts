/**
 * The sound of an episode comes from the podcast's own address and is only passed on, never kept.
 *
 * An audio player can't send the owner's token, so it gets a signed link that opens one file for
 * some hours.
 */
import { notebookOf, type Env } from './env';
import { CLIENT } from './feed';
import { same, toHex } from './password';
import { refuse } from './refuse';

/** Long enough for an episode with a long break. After that the app asks for a new link. */
const LINK_MS = 12 * 60 * 60_000;
const LINK = /^\/audio\/(\d+)\/([0-9a-f]{64})$/;
const PASSED_ON = ['Content-Length', 'Content-Range', 'Accept-Ranges'];

export async function handleAudioLink(request: Request, env: Env): Promise<Response> {
  const body = await request.json<{ feed?: unknown; feedId?: unknown }>().catch(() => null);
  if (!isWebAddress(body?.feed) || typeof body?.feedId !== 'string') return refuse(400, 'unknown');
  const listed = await notebookOf(env).findAudio(body.feed, body.feedId);
  // Podcast sites may send each request to another copy, with other ads. One link stays with one.
  const sound = isWebAddress(listed) ? await askForSound(listed, 'bytes=0-0') : null;
  await sound?.body?.cancel();
  if (!sound) return refuse(502, 'noAudio');
  const address = sound.url;
  const until = String(Date.now() + LINK_MS);
  const signature = await sign(until, address, env);
  return Response.json({ path: `/audio/${until}/${signature}?from=${encodeURIComponent(address)}` });
}

export async function handleAudio(url: URL, request: Request, env: Env): Promise<Response> {
  const [, until = '', signature = ''] = LINK.exec(url.pathname) ?? [];
  const address = url.searchParams.get('from') ?? '';
  const right = same(signature, await sign(until, address, env));
  if (!right || Number(until) < Date.now()) return refuse(403, 'unknown');

  const answer = await askForSound(address, request.headers.get('Range'));
  if (!answer) return refuse(502, 'noAudio');
  const type = answer.headers.get('Content-Type') ?? '';
  const headers = new Headers({ 'Content-Type': type.startsWith('audio/') ? type : 'audio/mpeg' });
  for (const name of PASSED_ON) {
    const value = answer.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(answer.body, { status: answer.status, headers });
}

/** Null when the site does not answer, or not with sound. */
async function askForSound(address: string, range: string | null): Promise<Response | null> {
  const headers = range ? { ...CLIENT, Range: range } : CLIENT;
  // Cloudflare must not keep it either.
  const answer = await fetch(address, { headers, cache: 'no-store' }).catch(() => null);
  // 416 tells the player that it asked for a part after the end.
  if (answer?.status === 416) return answer;
  const isPage = answer?.headers.get('Content-Type')?.startsWith('text/');
  if (answer?.ok && !isPage) return answer;
  await answer?.body?.cancel();
  return null;
}

function isWebAddress(value: unknown): value is string {
  return typeof value === 'string' && /^https?:\/\//.test(value) && URL.canParse(value);
}

/** Only this server knows the token, so nobody else can make a link. The token can't be read from it. */
async function sign(until: string, address: string, env: Env): Promise<string> {
  const text = new TextEncoder();
  const how = { name: 'HMAC', hash: 'SHA-256' };
  const key = await crypto.subtle.importKey('raw', text.encode(env.HF_TOKEN), how, false, ['sign']);
  return toHex(await crypto.subtle.sign('HMAC', key, text.encode(`audio\n${until}\n${address}`)));
}
