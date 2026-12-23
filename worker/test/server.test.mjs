import assert from 'node:assert/strict';
import { after, test } from 'node:test';

import { ORIGIN, startServer } from './run.mjs';

const EMAIL = 'owner@example.com';
const PASSWORD = 'grüner Zug im Mai';
const secrets = { OWNER_EMAIL: EMAIL, HF_TOKEN: 'hf_secret' };
const stops = [];
after(() => Promise.all(stops.map((stop) => stop())));

function start(options = {}) {
  const asked = [];
  const outside = async (request) => {
    asked.push({ url: request.url, token: request.headers.get('Authorization'), body: await request.text() });
    return options.outside?.(request) ?? Response.json({ name: 'Some_One', stage: 'RUNNING' });
  };
  const server = startServer({ secrets: options.secrets ?? secrets, outside });
  stops.push(server.stop);
  return { ...server, asked };
}
const enter = async (server, path, body, ip) => {
  const response = await server.send('POST', path, { body: { email: EMAIL, password: PASSWORD, ...body }, ip });
  return { status: response.status, ...(await response.json()) };
};

test('the owner signs up once, logs in anywhere, and logs out', async () => {
  const server = start();
  assert.equal((await enter(server, '/login')).problem, 'wrong');
  assert.equal((await enter(server, '/signup', { email: 'other@example.com' })).problem, 'notOwner');
  assert.equal((await enter(server, '/signup', { password: 'short' })).problem, 'weak');
  const first = await enter(server, '/signup', { email: ' Owner@Example.com ' });
  assert.match(first.token, /^\w{64}$/);
  assert.deepEqual(await enter(server, '/signup'), { status: 403, problem: 'closed' });

  assert.deepEqual(await enter(server, '/login', { password: 'wrong password' }), { status: 401, problem: 'wrong' });
  assert.equal((await enter(server, '/login', { email: 'other@example.com' })).problem, 'wrong');
  const second = await enter(server, '/login', { stay: true });
  assert.notEqual(second.token, first.token);

  assert.equal((await server.send('GET', '/podcast/stage', { token: first.token })).status, 200);
  assert.equal((await server.send('POST', '/logout', { token: first.token })).status, 200);
  assert.equal((await server.send('GET', '/podcast/stage', { token: first.token })).status, 401);
  assert.equal((await server.send('GET', '/podcast/stage', { token: second.token })).status, 200);
});

test('guessing the password is stopped, but only for the one who guesses', async () => {
  const server = start();
  await enter(server, '/signup');
  const guesses = Array.from({ length: 11 }, () => enter(server, '/login', { password: 'guess guess' }, '6.6.6.6'));
  const problems = (await Promise.all(guesses)).map(({ problem }) => problem);
  assert.equal(problems.filter((problem) => problem === 'wait').length, 1);
  assert.equal((await enter(server, '/login', {}, '6.6.6.6')).problem, 'wait');
  assert.ok((await enter(server, '/login')).token);
});

test('nobody reaches the podcast helper without logging in', async () => {
  const server = start();
  for (const token of [undefined, 'made0up']) {
    assert.equal((await server.send('POST', '/podcast/call/find', { token, body: {} })).status, 401);
  }
  assert.deepEqual(server.asked, []);
});

test('passes calls and files on with the token, and nothing else', async () => {
  const server = start({
    outside: (request) =>
      request.url.includes('/file=') ? new Response('sound', { headers: { 'Content-Type': 'audio/mpeg' } }) : null,
  });
  const { token } = await enter(server, '/signup');
  await server.send('POST', '/podcast/call/find', { token, body: { data: ['Easy German'] } });
  assert.deepEqual(server.asked.at(-1), {
    url: 'https://some-one-heft-podcast-helper.hf.space/gradio_api/call/find',
    token: 'Bearer hf_secret',
    body: '{"data":["Easy German"]}',
  });
  const file = await server.send('GET', '/podcast/file=/tmp/gradio/ab12/tmp_x1.mp3', { token });
  assert.equal(await file.text(), 'sound');
  assert.equal(file.headers.get('Content-Type'), 'audio/mpeg');

  const before = server.asked.length;
  for (const path of ['/file=/etc/passwd', '/file=/tmp/gradio/../../x.mp3', '/call/other', '/info', '/call/find/..%2f']) {
    assert.equal((await server.send('GET', `/podcast${path}`, { token })).status, 404, path);
  }
  assert.equal(server.asked.length, before);
});

test("a refusal from Hugging Face is not taken for the owner's own log-in", async () => {
  const server = start({ outside: () => new Response('no', { status: 401 }) });
  const { token } = await enter(server, '/signup');
  const response = await server.send('GET', '/podcast/stage', { token });
  assert.deepEqual([response.status, await response.json()], [502, { problem: 'helperToken' }]);
});

test('a helper that does not answer is a refusal, not a crash', async () => {
  const server = start({
    outside: (request) => {
      if (request.url.includes('hf.space')) throw new Error('no answer');
    },
  });
  const { token } = await enter(server, '/signup');
  const response = await server.send('POST', '/podcast/call/find', { token, body: { data: ['x'] } });
  assert.deepEqual([response.status, await response.json()], [502, { problem: 'helperRefused' }]);
});

test('says so while the secrets are missing', async () => {
  const server = start({ secrets: {} });
  assert.deepEqual(await enter(server, '/signup'), { status: 503, problem: 'notSetUp' });
});

test('only the app’s own address may read the answers in a browser', async () => {
  const server = start();
  const allowed = await server.send('OPTIONS', '/login');
  assert.equal(allowed.headers.get('Access-Control-Allow-Origin'), ORIGIN);
  assert.equal(allowed.headers.get('Access-Control-Allow-Headers'), 'authorization,content-type');
});
