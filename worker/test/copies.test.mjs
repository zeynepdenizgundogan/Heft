/** A podcast's site puts ads into some copies of an episode. The link should open one without. */
import assert from 'node:assert/strict';
import { after, test } from 'node:test';

import { startServer } from './run.mjs';

const secrets = { OWNER_EMAIL: 'owner@example.com', HF_TOKEN: 'hf_secret' };
const stops = [];
after(() => Promise.all(stops.map((stop) => stop())));

const PICTURE = 700;
/** The site stops answering before the length of this copy is known. */
const BROKEN = 99;
/** As the site makes it: a picture, then sound with 128,000 bits a second. */
function mp3(seconds) {
  const file = new Uint8Array(10 + PICTURE + seconds * 16_000);
  file.set([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, PICTURE >> 7, PICTURE & 127]);
  file.set([0xff, 0xfb, 0x90, 0], 10 + PICTURE);
  return file;
}

/**
 * `lengths` are the seconds of the copies it gives, one to each new listener. The last is repeated.
 * Like the real site, it gives the same copy again to a listener with the same name.
 */
async function start(lengths, duration = '<itunes:duration>1:00</itunes:duration>') {
  let given = 0;
  const listeners = new Map();
  const outside = (request) => {
    const { pathname } = new URL(request.url);
    if (pathname === '/feed') {
      return new Response(`<item><guid>ep</guid>${duration}<enclosure url="https://site.example/ep.mp3"/></item>`);
    }
    if (pathname === '/ep.mp3') {
      given++;
      const name = request.headers.get('User-Agent');
      if (!listeners.has(name)) listeners.set(name, lengths[Math.min(listeners.size, lengths.length - 1)]);
      const seconds = listeners.get(name);
      return new Response(null, { status: 302, headers: { Location: `/copy/${seconds}` } });
    }
    if (pathname === `/copy/${BROKEN}` && !request.headers.get('Range').startsWith('bytes=0-')) {
      return new Response(null, { status: 500 });
    }
    const file = mp3(Number(pathname.split('/')[2]));
    const [, from, to] = /^bytes=(\d+)-(\d+)$/.exec(request.headers.get('Range'));
    const headers = { 'Content-Type': 'audio/mpeg', 'Content-Range': `bytes ${from}-${to}/${file.length}` };
    return new Response(file.slice(Number(from), Number(to) + 1), { status: 206, headers });
  };
  const server = startServer({ secrets, outside });
  stops.push(server.stop);
  const body = { email: secrets.OWNER_EMAIL, password: 'grüner Zug im Mai' };
  const { token } = await (await server.send('POST', '/signup', { body })).json();
  const answer = await server.send('POST', '/audio', { token, body: { feed: 'https://site.example/feed', feedId: 'ep' } });
  const { path } = await answer.json();
  return { copy: new URL(path, 'https://x').searchParams.get('from').split('/').at(-1), given: () => given };
}

test('asks again until it gets the copy that is as long as the feed says', async () => {
  assert.equal((await start([86, 86, 112, 86, 86, 60, 86])).copy, '60');
});

test('takes a copy that is shorter than the feed says, because an ad only makes it longer', async () => {
  const { copy, given } = await start([50]);
  assert.equal(copy, '50');
  assert.ok(given() <= 4, String(given()));
});

test('takes the one with the shortest ad when all have ads, and does not ask forever', async () => {
  const { copy, given } = await start([112, 86, 112]);
  assert.equal(copy, '86');
  assert.ok(given() <= 12, String(given()));
});

test('prefers a copy that fits to one of unknown length', async () => {
  assert.equal((await start([BROKEN, 60])).copy, '60');
});

test('asks only once when the feed does not say how long the episode is', async () => {
  const { copy, given } = await start([86, 60], '');
  assert.deepEqual([copy, given()], ['86', 1]);
});
