/** On a test link the server gives the app too, so a branch can be tried without touching the real one. */
import type { Env } from './env';

/** Whether the request is for the app and not for the server. The app logs in for everything else it gets. */
export const isForSite = (request: Request, env: Env): boolean =>
  env.TEST_LINK !== undefined &&
  request.method === 'GET' &&
  !request.headers.has('Authorization') &&
  !new URL(request.url).pathname.startsWith('/audio/');

export async function handleSite(request: Request, env: Env): Promise<Response> {
  const file = (path: string) => env.DICTIONARY.fetch(`https://files/site${path}`);
  const answer = await file(new URL(request.url).pathname);
  // The app finds the page by its address.
  return answer.ok ? answer : file('/index.html');
}
