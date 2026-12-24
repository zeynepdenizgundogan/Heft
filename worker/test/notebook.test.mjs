import assert from 'node:assert/strict';
import { after, test } from 'node:test';

import { startServer } from './run.mjs';

const secrets = { OWNER_EMAIL: 'owner@example.com', HF_TOKEN: 'hf_secret' };
const stops = [];
after(() => Promise.all(stops.map((stop) => stop())));

/** A server whose owner is logged in. */
async function start() {
  const server = startServer({ secrets, outside: () => new Response('unexpected', { status: 500 }) });
  stops.push(server.stop);
  const body = { email: 'owner@example.com', password: 'grüner Zug im Mai' };
  const { token } = await (await server.send('POST', '/signup', { body })).json();
  const send = (method, path, body) => server.send(method, path, { token, body });
  const sync = async (changes) => {
    const nothing = { since: 0, added: [], removed: [], positions: [] };
    return (await send('POST', '/sync', { ...nothing, ...changes })).json();
  };
  return { dispatch: server.send, token, send, sync };
}
const word = (id, same = id) => ({ kind: 'word', id, same, value: { id, word: same } });
const episode = (id, same = id) => ({ kind: 'episode', id, same, value: { id, title: 'Größe' } });
const plain = ({ kind, id, value }) => ({ kind, id, value });

test('what one device adds or removes reaches the other', async () => {
  const { sync } = await start();
  const phone = await sync({ added: [word('a'), word('b')] });
  const tablet = await sync({ added: [word('c')] });
  assert.deepEqual(tablet.added, [word('a'), word('b'), word('c')].map(plain));

  assert.deepEqual((await sync({ since: phone.revision })).added, [plain(word('c'))]);
  const removed = await sync({ since: tablet.revision, removed: ['a'] });
  assert.deepEqual((await sync({ since: phone.revision })).removed, ['a']);
  assert.deepEqual((await sync({})).added.map(({ id }) => id), ['b', 'c']);
  assert.deepEqual(await sync({ since: removed.revision }), {
    revision: removed.revision, added: [], removed: [], positions: [],
  });
});

test('a device gets only the kinds it knows, and before there were sentences it named none', async () => {
  const { sync } = await start();
  const sentence = { kind: 'sentence', id: 's', same: 's', value: { id: 's', text: 'Größe' } };
  const kinds = ['word', 'episode', 'sentence'];
  const news = await sync({ kinds, added: [word('a'), sentence] });
  assert.deepEqual(news.added, [word('a'), sentence].map(plain));
  assert.deepEqual((await sync({})).added, [plain(word('a'))]);
  assert.deepEqual((await sync({ kinds: ['sentence'] })).added, [plain(sentence)]);
});

test('sending something twice changes nothing, and a removed item never comes back', async () => {
  const { sync } = await start();
  const { revision } = await sync({ added: [word('a')] });
  assert.equal((await sync({ added: [word('a')], since: revision })).revision, revision);
  const gone = await sync({ removed: ['a'], since: revision });
  assert.equal((await sync({ removed: ['a'], since: gone.revision })).revision, gone.revision);
  const again = await sync({ added: [word('a')], since: gone.revision });
  assert.deepEqual([again.added, again.removed], [[], ['a']]);
});

test('the same word saved on two devices is kept once', async () => {
  const { sync } = await start();
  await sync({ added: [word('phone', 'der Zug')] });
  const tablet = await sync({ added: [word('tablet', 'der Zug')] });
  assert.deepEqual(tablet.added.map(({ id }) => id), ['phone']);
  assert.deepEqual(tablet.removed, ['tablet']);
  // After it was removed, it can be saved again.
  const again = await sync({ removed: ['phone'], added: [word('new', 'der Zug')] });
  assert.deepEqual(again.added.map(({ id }) => id), ['new']);
});

test('the place that was listened to last wins', async () => {
  const { sync } = await start();
  await sync({ added: [episode('e')], positions: [{ id: 'e', seconds: 700, at: 20 }] });
  const late = await sync({ positions: [{ id: 'e', seconds: 5, at: 10 }] });
  assert.deepEqual(late.positions, [{ id: 'e', seconds: 700, at: 20 }]);
  await sync({ positions: [{ id: 'e', seconds: 900, at: 30 }, { id: 'unknown', seconds: 1, at: 1 }] });
  assert.deepEqual((await sync({})).positions, [{ id: 'e', seconds: 900, at: 30 }]);
  await sync({ removed: ['e'] });
  assert.deepEqual((await sync({})).positions, []);
});

test('keeps the transcript of an episode until it is removed', async () => {
  const { send, sync } = await start();
  assert.equal((await send('POST', '/episodes/e/transcript', new TextEncoder().encode('{"ü":1}'))).status, 200);
  await sync({ added: [episode('e')] });
  assert.deepEqual(await (await send('GET', '/episodes/e/transcript')).json(), { ü: 1 });

  await sync({ removed: ['e'] });
  const gone = await send('GET', '/episodes/e/transcript');
  assert.deepEqual([gone.status, await gone.json()], [404, { problem: 'gone' }]);
});

test('takes no audio', async () => {
  const { send } = await start();
  assert.equal((await send('POST', '/episodes/e/0', new Uint8Array([1]))).status, 404);
});

test('drops the transcript of an episode that another device had already sent', async () => {
  const { send, sync } = await start();
  await sync({ added: [episode('first', 'feed 720')] });
  await send('POST', '/episodes/second/transcript', new Uint8Array([1]));
  assert.deepEqual((await sync({ added: [episode('second', 'feed 720')] })).removed, ['second']);
  assert.equal((await send('GET', '/episodes/second/transcript')).status, 404);
});

test('refuses strangers, and requests that make no sense', async () => {
  const server = await start();
  for (const path of ['/sync', '/episodes/e/transcript']) {
    assert.equal((await server.dispatch('POST', path, { body: {} })).status, 401);
  }
  assert.equal((await server.send('POST', '/sync', { since: 0 })).status, 400);
  assert.equal((await server.send('POST', '/sync', { since: 0, added: [{ id: 1 }], removed: [], positions: [] })).status, 400);
  for (const path of ['/episodes/e/other', '/episodes/../0', '/episodes/e']) {
    assert.equal((await server.send('GET', path)).status, 404, path);
  }
  assert.equal((await server.send('POST', '/episodes/e/transcript', new Uint8Array(3 * 1024 * 1024))).status, 400);
});
