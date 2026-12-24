/**
 * The sound of an episode comes from the podcast's own address and is only passed on, never kept.
 *
 * An audio player can't send the owner's token, so it gets a signed link that opens one file for
 * some hours.
 */
import type { Env } from './env';
import { findAudio } from './feed';
import { same, toHex } from './password';
import { refuse } from './refuse';

/** Long enough for an episode with a long break. After that the app asks for a new link. */
const LINK_MS = 12 * 60 * 60_000;
const LINK = /^\/audio\/(\d+)\/([0-9a-f]{64})$/;
/** Some podcast sites refuse a request that doesn't say who asks. */
const CLIENT = { 'User-Agent': 'podcast-client' };
const PASSED_ON = ['Content-Length', 'Content-Range', 'Accept-Ranges'];

export async function handleAudioLink(request: Request, env: Env): Promise<Response> {
  const body = await request.json<{ feed?: unknown; feedId?: unknown }>().catch(() => null);
  if (!isWebAddress(body?.feed) || typeof body?.feedId !== 'string') return refuse(400, 'unknown');
  const address = await lookUp(body.feed, body.feedId);
  if (!isWebAddress(address)) return refuse(502, 'noAudio');
  const until = String(Date.now() + LINK_MS);
  const signature = await sign(until, address, env);
  return Response.json({ path: `/audio/${until}/${signature}?from=${encodeURIComponent(address)}` });
}

export async function handleAudio(url: URL, request: Request, env: Env): Promise<Response> {
  const [, until = '', signature = ''] = LINK.exec(url.pathname) ?? [];
  const address = url.searchParams.get('from') ?? '';
  const right = same(signature, await sign(until, address, env));
  if (!right || Number(until) < Date.now()) return refuse(403, 'unknown');

  const range = request.headers.get('Range');
  const answer = await ask(address, range ? { ...CLIENT, Range: range } : CLIENT);
  // 416 tells the player that it asked for a part after the end.
  if (!answer?.ok && answer?.status !== 416) return refuse(502, 'noAudio');
  const type = answer.headers.get('Content-Type') ?? '';
  const headers = new Headers({ 'Content-Type': type.startsWith('audio/') ? type : 'audio/mpeg' });
  for (const name of PASSED_ON) {
    const value = answer.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(answer.body, { status: answer.status, headers });
}

async function lookUp(feed: string, episodeId: string): Promise<string | null> {
  const answer = await ask(feed, CLIENT);
  if (!answer?.ok || !answer.body) return null;
  return findAudio(answer.body, episodeId).catch(() => null);
}

/** Null when the site does not answer at all. */
const ask = (address: string, headers: HeadersInit): Promise<Response | null> =>
  fetch(address, { headers }).catch(() => null);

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
