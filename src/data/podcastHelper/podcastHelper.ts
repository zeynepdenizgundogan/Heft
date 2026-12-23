import {
  HelperError,
  type HelperAccess,
  type HelperOptions,
  type PodcastHelper,
} from '../types';

const HUB = 'https://huggingface.co/api';
const SPACE_NAME = 'heft-podcast-helper';
const WAKING = ['SLEEPING', 'BUILDING', 'APP_STARTING'];
const WAKING_CHECK_MS = 5_000;
const WAKING_CHECKS = 60;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** The one place in the app that uses the network. */
export function createPodcastHelper(request = fetch, pause = wait): PodcastHelper {
  async function send(url: string, token: string, init: RequestInit = {}): Promise<Response> {
    try {
      const headers = { ...init.headers, Authorization: `Bearer ${token}` };
      return await request(url, { ...init, headers });
    } catch (error) {
      if (init.signal?.aborted) throw error;
      throw new HelperError('offline');
    }
  }

  /** Reads an answer. The connection can be lost halfway, for example because the phone was locked. */
  async function read<T>(body: Promise<T>, signal?: AbortSignal): Promise<T> {
    try {
      return await body;
    } catch (error) {
      if (signal?.aborted) throw error;
      throw new HelperError('offline');
    }
  }

  async function stage({ owner, token }: HelperAccess, signal?: AbortSignal): Promise<string> {
    const response = await send(`${HUB}/spaces/${owner}/${SPACE_NAME}/runtime`, token, { signal });
    if (response.status === 401 || response.status === 403) throw new HelperError('token');
    if (!response.ok) throw new HelperError('missing');
    return (await read(response.json(), signal)).stage;
  }

  /** Starts a call. When the helper sleeps, the request wakes it up, and we ask again until it runs. */
  async function start(
    access: HelperAccess,
    url: string,
    data: string[],
    { signal, onWaking }: HelperOptions,
  ): Promise<string> {
    const init = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data }),
      signal,
    };
    let waking = false;
    for (let check = 0; check < WAKING_CHECKS; check++) {
      // While the helper starts, browsers may not even let us see the refusal.
      const response = await send(url, access.token, init).catch((error) => {
        if (signal?.aborted) throw error;
        return null;
      });
      if (response?.ok) return (await read(response.json(), signal)).event_id;
      const now = await stage(access, signal);
      // It may have finished waking up just after it refused us. Then we ask once more.
      const justWoke = waking && now === 'RUNNING';
      waking = WAKING.includes(now);
      if (!waking && !justWoke) {
        throw new HelperError(response ? 'other' : 'offline');
      }
      if (check === 0) onWaking?.();
      await pause(WAKING_CHECK_MS);
    }
    throw new HelperError('asleep');
  }

  async function call<T>(
    access: HelperAccess,
    name: string,
    data: string[],
    options: HelperOptions = {},
  ): Promise<T> {
    const url = `${address(access)}/call/${name}`;
    const id = await start(access, url, data, options);
    const response = await send(`${url}/${id}`, access.token, { signal: options.signal });
    if (!response.ok) throw new HelperError('other');
    return readResult<T>(await read(response.text(), options.signal));
  }

  return {
    async connect(pasted) {
      const token = pasted.trim();
      const response = await send(`${HUB}/whoami-v2`, token);
      if (!response.ok) throw new HelperError('token');
      const access = { owner: (await read(response.json())).name, token };
      await stage(access);
      return access;
    },
    find: (access, name, options) => call(access, 'find', [name], options),
    episodes: (access, feed, options) => call(access, 'episodes', [feed], options),
    async audio(access, feed, episodeId, options) {
      const file = await call<{ path: string }>(access, 'audio', [feed, episodeId], options);
      const url = `${address(access)}/file=${file.path}`;
      const response = await send(url, access.token, { signal: options?.signal });
      if (!response.ok) throw new HelperError('other');
      return read(response.arrayBuffer(), options?.signal);
    },
    transcript: (access, feed, episodeId, options) =>
      call(access, 'transcribe', [feed, episodeId], options),
  };
}

function address({ owner }: HelperAccess): string {
  const name = `${owner}-${SPACE_NAME}`.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return `https://${name}.hf.space/gradio_api`;
}

/** The answer is a list of events. The last one has the result or the reason of the failure. */
function readResult<T>(events: string): T {
  const [, name, json] = /event: (\w+)\ndata: (.*)\s*$/.exec(events) ?? [];
  if (!json) throw new HelperError('offline');
  const data = JSON.parse(json);
  if (name === 'complete') return data[0];
  const reason = String(data?.error ?? '');
  if (/quota/i.test(`${data?.title} ${reason}`)) {
    throw new HelperError('quota', /in (\d+:\d+)/.exec(reason)?.[1] ?? null);
  }
  throw new HelperError('other', reason || null);
}
