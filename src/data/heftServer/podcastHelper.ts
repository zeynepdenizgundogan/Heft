import { ServerError, type HelperOptions, type PodcastHelper, type Session } from '../types';
import type { Ask } from './ask';

const WAKING = ['SLEEPING', 'BUILDING', 'APP_STARTING'];
const WAKING_CHECK_MS = 5_000;
const WAKING_CHECKS = 60;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Reaches the podcast helper (see `server/`) through Heft's own server. */
export function createPodcastHelper(ask: Ask, pause = wait): PodcastHelper {
  /** Starts a call. When the helper sleeps, the request wakes it up, and we ask again until it runs. */
  async function start(
    { token }: Session,
    path: string,
    data: string[],
    { signal, onWaking }: HelperOptions,
  ): Promise<string> {
    let waking = false;
    for (let check = 0; check < WAKING_CHECKS; check++) {
      try {
        return (await ask<{ event_id: string }>(path, { token, post: { data }, signal })).event_id;
      } catch (error) {
        const refused = error instanceof ServerError && error.problem === 'helperRefused';
        if (!refused) throw error;
      }
      const { stage } = await ask<{ stage: string }>('/podcast/stage', { token, signal });
      // It may have finished waking up just after it refused us. Then we ask once more.
      const justWoke = waking && stage === 'RUNNING';
      waking = WAKING.includes(stage);
      if (!waking && !justWoke) throw new ServerError('helperRefused');
      if (check === 0) onWaking?.();
      await pause(WAKING_CHECK_MS);
    }
    throw new ServerError('asleep');
  }

  async function call<T>(
    session: Session,
    name: string,
    data: string[],
    options: HelperOptions = {},
  ): Promise<T> {
    const path = `/podcast/call/${name}`;
    const id = await start(session, path, data, options);
    const { token } = session;
    const events = await ask<string>(`${path}/${id}`, { token, as: 'text', signal: options.signal });
    return readResult<T>(events);
  }

  return {
    find: (session, name, options) => call(session, 'find', [name], options),
    episodes: (session, feed, options) => call(session, 'episodes', [feed], options),
    async audio(session, feed, episodeId, options) {
      const file = await call<{ path: string }>(session, 'audio', [feed, episodeId], options);
      const { token } = session;
      const signal = options?.signal;
      return ask(`/podcast/file=${file.path}`, { token, as: 'arrayBuffer', signal });
    },
    transcript: (session, feed, episodeId, options) =>
      call(session, 'transcribe', [feed, episodeId], options),
  };
}

/** The answer is a list of events. The last one has the result or the reason of the failure. */
function readResult<T>(events: string): T {
  const [, name, json] = /event: (\w+)\ndata: (.*)\s*$/.exec(events) ?? [];
  if (!json) throw new ServerError('offline');
  const data = JSON.parse(json);
  if (name === 'complete') return data[0];
  const reason = String(data?.error ?? '');
  if (/quota/i.test(`${data?.title} ${reason}`)) {
    throw new ServerError('quota', /in (\d+:\d+)/.exec(reason)?.[1] ?? null);
  }
  throw new ServerError('other', reason || null);
}
