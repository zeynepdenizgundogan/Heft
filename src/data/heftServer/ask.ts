import { SERVER_PROBLEMS, ServerError, type ServerProblem } from '../types';

export const SERVER = 'https://heft.zeynepdenizgundogan.workers.dev';

interface Question {
  token?: string;
  /** Sends this as JSON in a POST request. */
  post?: object;
  /** Sends this as it is in a POST request. */
  postFile?: ArrayBuffer;
  as?: 'json' | 'text' | 'arrayBuffer';
  signal?: AbortSignal;
}

export type Ask = <T>(path: string, question?: Question) => Promise<T>;

/** Talks to Heft's own server (see `worker/`). The one place in the app that uses the network. */
export function createAsk(request = fetch): Ask {
  return async (path, { token, post, postFile, as = 'json', signal } = {}) => {
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (post) headers['Content-Type'] = 'application/json';
    try {
      const response = await request(SERVER + path, {
        method: post || postFile ? 'POST' : 'GET',
        headers,
        body: postFile ?? (post && JSON.stringify(post)),
        signal,
      });
      if (!response.ok) throw new ServerError(await problemIn(response));
      return await response[as]();
    } catch (error) {
      if (signal?.aborted || error instanceof ServerError) throw error;
      // The connection can also be lost halfway, for example because the phone was locked.
      throw new ServerError('offline');
    }
  };
}

async function problemIn(response: Response): Promise<ServerProblem> {
  const answer = await response.json().catch(() => null);
  return SERVER_PROBLEMS.find((problem) => problem === answer?.problem) ?? 'other';
}
