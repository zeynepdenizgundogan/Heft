import type { HelperAccess, HelperError } from '../types';
import { createPodcastHelper } from './podcastHelper';

const ACCESS: HelperAccess = { owner: 'Some_One', token: 'secret' };
const SPACE = 'https://some-one-heft-podcast-helper.hf.space';
const RUNTIME = 'https://huggingface.co/api/spaces/Some_One/heft-podcast-helper/runtime';

type Answer = { status?: number; body?: unknown } | 'no network' | 'cut off';

/** Answers each address in turn. The last answer is repeated. */
function serve(answers: Record<string, Answer[]>) {
  const requests: { url: string; headers: Record<string, string>; body?: string }[] = [];
  const request = async (url: string, init: RequestInit = {}) => {
    requests.push({
      url,
      headers: init.headers as Record<string, string>,
      body: init.body as string | undefined,
    });
    const left = answers[url];
    const answer = left && left.length > 1 ? left.shift() : left?.[0];
    if (!answer || answer === 'no network') throw new TypeError('Load failed');
    if (answer === 'cut off') {
      return { status: 200, ok: true, json: () => Promise.reject(new TypeError('Load failed')) };
    }
    const { status = 200, body } = answer;
    return {
      status,
      ok: status < 400,
      json: async () => body,
      text: async () => body,
      arrayBuffer: async () => body,
    };
  };
  const helper = createPodcastHelper(request as unknown as typeof fetch, async () => undefined);
  return { helper, requests };
}

const started: Answer = { body: { event_id: 'e1' } };
const event = (name: string, data: unknown): Answer => ({
  body: `event: heartbeat\ndata: null\n\nevent: ${name}\ndata: ${JSON.stringify(data)}\n\n`,
});
const call = (name: string) => `${SPACE}/gradio_api/call/${name}`;
const problem = (promise: Promise<unknown>): Promise<HelperError> =>
  promise.then(
    () => Promise.reject(new Error('It should have failed.')),
    (error) => error,
  );

it('finds podcasts, and sends the token only in a header', async () => {
  const podcasts = [{ title: 'Easy German', author: 'Cari', feed: 'https://feed.example' }];
  const { helper, requests } = serve({
    [call('find')]: [started],
    [call('find/e1')]: [event('complete', [podcasts])],
  });
  expect(await helper.find(ACCESS, 'Easy German')).toEqual(podcasts);
  expect(requests[0]?.body).toBe('{"data":["Easy German"]}');
  expect(requests.map(({ headers }) => headers.Authorization)).toEqual([
    'Bearer secret',
    'Bearer secret',
  ]);
  expect(requests.some(({ url }) => url.includes('secret'))).toBe(false);
});

it('downloads the audio from the helper itself, whatever address the answer has', async () => {
  const audio = new ArrayBuffer(3);
  const { helper } = serve({
    [call('audio')]: [started],
    [call('audio/e1')]: [event('complete', [{ path: '/tmp/x.mp3', url: 'https://evil.example' }])],
    [`${SPACE}/gradio_api/file=/tmp/x.mp3`]: [{ body: audio }],
  });
  expect(await helper.audio(ACCESS, 'feed', 'id')).toBe(audio);
});

it('passes on the reason the helper gives', async () => {
  const { helper } = serve({
    [call('episodes')]: [started],
    [call('episodes/e1')]: [event('error', { error: 'The feed could not be read.' })],
  });
  const error = await problem(helper.episodes(ACCESS, 'feed'));
  expect(error).toMatchObject({ problem: 'other', detail: 'The feed could not be read.' });
});

it('says when the free time is used up and when there is more', async () => {
  const { helper } = serve({
    [call('transcribe')]: [started],
    [call('transcribe/e1')]: [
      event('error', {
        title: 'ZeroGPU quota exceeded',
        error: 'You have exceeded your free ZeroGPU quota. Try again in 22:59:27. Subscribe',
      }),
    ],
  });
  const error = await problem(helper.transcript(ACCESS, 'feed', 'id'));
  expect(error).toMatchObject({ problem: 'quota', detail: '22:59' });
});

it('waits while the helper wakes up, and says so once', async () => {
  const { helper } = serve({
    [call('find')]: ['no network', { status: 503 }, started],
    [call('find/e1')]: [event('complete', [[]])],
    [RUNTIME]: [{ body: { stage: 'SLEEPING' } }, { body: { stage: 'APP_STARTING' } }],
  });
  const onWaking = jest.fn();
  expect(await helper.find(ACCESS, 'x', { onWaking })).toEqual([]);
  expect(onWaking).toHaveBeenCalledTimes(1);
});

it('goes on when the helper finishes waking up between two questions', async () => {
  const { helper } = serve({
    [call('find')]: ['no network', 'no network', started],
    [call('find/e1')]: [event('complete', [[]])],
    [RUNTIME]: [{ body: { stage: 'APP_STARTING' } }, { body: { stage: 'RUNNING' } }],
  });
  expect(await helper.find(ACCESS, 'x')).toEqual([]);
});

it('says the connection was lost when an answer is cut off', async () => {
  const cut = serve({ [call('find')]: ['cut off'] });
  expect((await problem(cut.helper.find(ACCESS, 'x'))).problem).toBe('offline');
});

it('gives up when the helper does not wake up', async () => {
  const { helper } = serve({
    [call('find')]: [{ status: 503 }],
    [RUNTIME]: [{ body: { stage: 'APP_STARTING' } }],
  });
  expect((await problem(helper.find(ACCESS, 'x'))).problem).toBe('asleep');
});

it('tells no internet, a bad token and a missing helper apart', async () => {
  expect((await problem(serve({}).helper.find(ACCESS, 'x'))).problem).toBe('offline');
  const refused = serve({ [call('find')]: [{ status: 404 }], [RUNTIME]: [{ status: 401 }] });
  expect((await problem(refused.helper.find(ACCESS, 'x'))).problem).toBe('token');
  const missing = serve({ [call('find')]: [{ status: 404 }], [RUNTIME]: [{ status: 404 }] });
  expect((await problem(missing.helper.find(ACCESS, 'x'))).problem).toBe('missing');
});

it('connects with a token that belongs to the helper’s owner', async () => {
  const WHOAMI = 'https://huggingface.co/api/whoami-v2';
  const { helper } = serve({
    [WHOAMI]: [{ body: { name: 'Some_One' } }],
    [RUNTIME]: [{ body: { stage: 'RUNNING' } }],
  });
  expect(await helper.connect(' secret\n')).toEqual(ACCESS);
  const wrong = serve({ [WHOAMI]: [{ status: 401 }] });
  expect((await problem(wrong.helper.connect('x'))).problem).toBe('token');
});
