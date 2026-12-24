/** Listening to an episode that is not on the device: the sound comes from the podcast itself. */
import assert from 'node:assert/strict';
import { after, test } from 'node:test';

import { startServer } from './run.mjs';

const FEED = 'https://feed.example/easy.xml';
const SOUND = 'https://cdn.example/720.mp3?a=1&b=2';
const SOUND_BYTES = Uint8Array.from({ length: 1000 }, (_, index) => index % 251);
const secrets = { OWNER_EMAIL: 'owner@example.com', HF_TOKEN: 'hf_secret' };
const stops = [];
after(() => Promise.all(stops.map((stop) => stop())));

const item = (guid, url, notes = '') =>
  `<item><title>${guid}</title><description><![CDATA[<p>${notes}</p>]]></description>
   ${guid ? `<guid isPermaLink="false">${guid}</guid>` : ''}<enclosure length="1" type="audio/mpeg" url="${url}"/></item>`;
const FEED_TEXT = `<?xml version="1.0"?><rss><channel><title>Easy</title>
  ${item('ep-721', 'https://cdn.example/721.mp3', 'x'.repeat(200_000))}
  <item><title>News without sound</title><guid>ep-news</guid></item>
  ${item('<![CDATA[ep 720 & ü]]>', 'https://cdn.example/720.mp3?a=1&amp;b=2')}
  ${item('ep-gone', 'https://cdn.example/gone.mp3')}
  ${item('', 'https://cdn.example/old.mp3')}</channel></rss>`;

/** Answers as a podcast's site does: the first address sends us on, and parts can be asked for. */
function podcastSite(request) {
  const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get('Range') ?? '');
  if (request.url === FEED) return new Response(FEED_TEXT);
  if (request.url === SOUND) return new Response(null, { status: 302, headers: { Location: 'https://cdn.example/real' } });
  if (request.url === 'https://cdn.example/gone.mp3') return new Response('no', { status: 404 });
  const headers = { 'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes', 'Content-Length': '1000' };
  if (!range) return new Response(SOUND_BYTES, { headers });
  const [from, to] = [Number(range[1]), Math.min(Number(range[2] || 999), 999)];
  headers['Content-Length'] = String(to + 1 - from);
  headers['Content-Range'] = `bytes ${from}-${to}/1000`;
  return new Response(SOUND_BYTES.slice(from, to + 1), { status: 206, headers });
}

async function start(outside = podcastSite) {
  const asked = [];
  const server = startServer({ secrets, outside: (request) => (asked.push(request), outside(request)) });
  stops.push(server.stop);
  const body = { email: secrets.OWNER_EMAIL, password: 'grüner Zug im Mai' };
  const { token } = await (await server.send('POST', '/signup', { body })).json();
  const link = (feedId, feed = FEED) => server.send('POST', '/audio', { token, body: { feed, feedId } });
  return { ...server, asked, link };
}

test('a link plays the sound without logging in, whole or in parts, and keeps nothing', async () => {
  const { send, link, asked } = await start();
  const { path } = await (await link('ep 720 & ü')).json();
  const whole = await send('GET', path);
  assert.deepEqual([whole.status, whole.headers.get('Content-Type')], [200, 'audio/mpeg']);
  assert.deepEqual(new Uint8Array(await whole.arrayBuffer()), SOUND_BYTES);

  const part = await send('GET', path, { headers: { Range: 'bytes=500-509' } });
  assert.equal(part.status, 206);
  assert.equal(part.headers.get('Content-Range'), 'bytes 500-509/1000');
  assert.equal(part.headers.get('Content-Length'), '10');
  assert.equal(part.headers.get('Accept-Ranges'), 'bytes');
  assert.deepEqual(new Uint8Array(await part.arrayBuffer()), SOUND_BYTES.slice(500, 510));

  // Neither the owner's token nor Hugging Face's goes to the podcast's site.
  assert.ok(asked.every((request) => !request.headers.has('Authorization')));
});

test('finds an episode that has no id of its own by its address', async () => {
  const { link } = await start();
  const { path } = await (await link('https://cdn.example/old.mp3')).json();
  assert.match(decodeURIComponent(path), /from=https:\/\/cdn\.example\/old\.mp3$/);
});

test('stays with one copy, though the podcast gives another one each time it is asked', async () => {
  let copy = 0;
  const { send, link, asked } = await start((request) => {
    if (request.url === FEED) return new Response(FEED_TEXT);
    const { pathname } = new URL(request.url);
    if (!pathname.startsWith('/copy')) {
      return new Response(null, { status: 302, headers: { Location: `/copy${++copy}` } });
    }
    return new Response(pathname, { headers: { 'Content-Type': 'audio/mpeg' } });
  });
  const { path } = await (await link('ep-721')).json();
  for (let time = 0; time < 2; time++) assert.equal(await (await send('GET', path)).text(), '/copy1');
  // Cloudflare must not keep the sound either.
  assert.equal(asked.at(-1).headers.get('Cache-Control'), 'no-cache');
});

test('does not take a web page for the sound', async () => {
  const page = () => new Response('<h1>Not in your country</h1>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  let blocked = false;
  const { send, link } = await start((request) => (blocked && request.url !== FEED ? page() : podcastSite(request)));
  const { path } = await (await link('ep 720 & ü')).json();
  blocked = true;
  for (const answer of [await send('GET', path), await link('ep 720 & ü')]) {
    assert.deepEqual([answer.status, await answer.json()], [502, { problem: 'noAudio' }]);
  }
});

test('nobody gets a link without logging in, and a changed link does not work', async () => {
  const { send, link, asked } = await start();
  assert.equal((await send('POST', '/audio', { body: { feed: FEED, feedId: 'ep-721' } })).status, 401);
  const { path } = await (await link('ep-721')).json();
  const before = asked.length;
  const [, until] = /^\/audio\/(\d+)\//.exec(path);
  const changed = [
    path.replace('721.mp3', '720.mp3'),
    path.replace(until, String(Number(until) + 1)),
    path.replace(/\/[0-9a-f]{64}/, `/${'0'.repeat(64)}`),
    path.replace(/\?.*/, ''),
    '/audio/1/2',
  ];
  for (const other of changed) assert.equal((await send('GET', other)).status, 403, other);
  assert.equal(asked.length, before);
});

test('a link stops working after some hours', async () => {
  const { link } = await start();
  const { path } = await (await link('ep-721')).json();
  const hours = (Number(/^\/audio\/(\d+)\//.exec(path)[1]) - Date.now()) / 3_600_000;
  assert.ok(hours > 11 && hours <= 12, String(hours));
});

test('says so when the podcast does not give the sound', async () => {
  const none = { problem: 'noAudio' };
  const { link } = await start();
  for (const response of [await link('ep-unknown'), await link('ep-news'), await link('ep-gone'), await link('x', 'https://gone.example')]) {
    assert.deepEqual([response.status, await response.json()], [502, none]);
  }
  for (const feed of ['file:///etc/passwd', 'x', 7]) assert.equal((await link('x', feed)).status, 400);
  const broken = await start(() => { throw new Error('no answer'); });
  assert.deepEqual(await (await broken.link('ep-721')).json(), none);
});
