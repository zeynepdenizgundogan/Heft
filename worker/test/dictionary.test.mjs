/** Looking up words. The answers come from the real files in `worker/dictionary/`. */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

import { startServer } from './run.mjs';

const secrets = { OWNER_EMAIL: 'owner@example.com', HF_TOKEN: 'hf_secret' };
let server;
let token;
before(async () => {
  server = startServer({ secrets, outside: () => new Response(null, { status: 500 }) });
  const body = { email: secrets.OWNER_EMAIL, password: 'grüner Zug im Mai' };
  ({ token } = await (await server.send('POST', '/signup', { body })).json());
});
after(() => server.stop());

const ask = (words) => server.send('POST', '/words', { token, body: { words } });

test('gives the entries of the words it knows', async () => {
  const found = await (await ask(['anrufen', 'Tür', 'anrufenx', 'constructor'])).json();
  assert.deepEqual(Object.keys(found).sort(), ['Tür', 'anrufen']);
  assert.equal(found.anrufen[0].kind, 'verb');
  assert.match(found.anrufen[0].senses[0].meaning, /to call/);
  assert.match(found.anrufen[0].senses[0].example.german, /an\.$/);
});

test('keeps "essen" and "das Essen" apart', async () => {
  const found = await (await ask(['essen', 'Essen'])).json();
  assert.deepEqual([found.essen[0].kind, found.Essen[0].kind], ['verb', 'noun']);
});

test('refuses strangers, and questions that are too long or not words', async () => {
  assert.equal((await server.send('POST', '/words', { body: { words: ['Tür'] } })).status, 401);
  assert.equal((await ask(Array(41).fill('Tür'))).status, 400);
  assert.equal((await ask([1])).status, 400);
  assert.equal((await ask('Tür')).status, 400);
});
