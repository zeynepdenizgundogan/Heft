/** Passes the app's requests on to the owner's private Space, and adds the token on the way. */
const HUB = 'https://huggingface.co/api';
const SPACE_NAME = 'heft-podcast-helper';
const CALL = /^\/call\/(find|episodes|audio|transcribe)(\/\w+)?$/;
const FILE = /^\/file=\/tmp\/gradio\/\w+\/\w+\.mp3$/;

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

  if (path === '/stage') {
    const answer = await fetch(`${HUB}/spaces/${ownerName}/${SPACE_NAME}/runtime`, { headers });
    if (!answer.ok) return refuse(502, answer.status === 401 ? 'helperToken' : 'helperMissing');
    return Response.json({ stage: (await answer.json<{ stage: string }>()).stage });
  }

  if (!CALL.test(path) && !FILE.test(path)) return refuse(404, 'unknown');
  const space = `${ownerName}-${SPACE_NAME}`.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const answer = await fetch(`https://${space}.hf.space/gradio_api${path}`, {
    method: request.method,
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: request.method === 'POST' ? await request.text() : undefined,
  });
  // The app takes 401 for "log in again", so a refusal from the Space must look different.
  if (!answer.ok) return refuse(502, 'helperRefused');
  const type = answer.headers.get('Content-Type') ?? 'application/octet-stream';
  return new Response(answer.body, { headers: { 'Content-Type': type } });
}

export function refuse(status: number, problem: string): Response {
  return Response.json({ problem }, { status });
}
