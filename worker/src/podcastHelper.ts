/** Passes the app's requests on to the owner's private Space, and adds the token on the way. */
import { refuse } from './refuse';

const HUB = 'https://huggingface.co/api';
const SPACE_NAME = 'heft-podcast-helper';
const WAKE_MS = 5_000;
const CALL = /^\/call\/(find|episodes|audio|transcribe)(\/\w+)?$/;

let ownerName: string | null = null;

export async function askPodcastHelper(path: string, request: Request, token: string): Promise<Response> {
  try {
    return await passOn(path, request, token);
  } catch (error) {
    // Hugging Face did not answer at all, for example while the helper starts.
    console.error(error);
    return refuse(502, 'helperRefused');
  }
}

async function passOn(path: string, request: Request, token: string): Promise<Response> {
  const headers = { Authorization: `Bearer ${token}` };
  if (!ownerName) {
    const answer = await fetch(`${HUB}/whoami-v2`, { headers });
    if (!answer.ok) return refuse(502, answer.status === 401 ? 'helperToken' : 'helperMissing');
    ownerName = (await answer.json<{ name: string }>()).name;
  }

  const name = `${ownerName}-${SPACE_NAME}`.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const space = `https://${name}.hf.space/gradio_api`;

  if (path === '/stage') {
    const answer = await fetch(`${HUB}/spaces/${ownerName}/${SPACE_NAME}/runtime`, { headers });
    if (!answer.ok) return refuse(502, answer.status === 401 ? 'helperToken' : 'helperMissing');
    const { stage } = await answer.json<{ stage: string }>();
    // Hugging Face starts a sleeping Space for a visitor, and a call alone was not enough once.
    // The page answers only after the start, so nobody waits for it.
    if (stage === 'SLEEPING') {
      await fetch(`${space}/info`, { headers, signal: AbortSignal.timeout(WAKE_MS) }).catch(() => undefined);
    }
    return Response.json({ stage });
  }

  if (!CALL.test(path)) return refuse(404, 'unknown');
  const answer = await fetch(`${space}${path}`, {
    method: request.method,
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: request.method === 'POST' ? await request.text() : undefined,
  });
  // The app takes 401 for "log in again", so a refusal from the Space must look different.
  if (!answer.ok) return refuse(502, 'helperRefused');
  const type = answer.headers.get('Content-Type') ?? 'application/octet-stream';
  return new Response(answer.body, { headers: { 'Content-Type': type } });
}
