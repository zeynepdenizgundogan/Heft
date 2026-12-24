/** A test link: Heft's server for one branch, which also gives the app itself. */
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';

import { startServer } from './run.mjs';

const SECRETS = { OWNER_EMAIL: 'owner@example.com', HF_TOKEN: 'hf' };
const FILES = { '/site/index.html': 'the app', '/site/_expo/app.js': 'code' };
const files = async (request) => {
  const text = FILES[new URL(request.url).pathname];
  return new Response(text ?? 'nothing', { status: text ? 200 : 404 });
};
const start = (bindings) => startServer({ secrets: { ...SECRETS, ...bindings }, files });

describe('a test link', () => {
  let server;
  before(() => (server = start({ TEST_LINK: 'yes' })));
  after(() => server.stop());

  const textOf = async (path) => (await server.send('GET', path)).text();

  it('gives the files of the app, and the app itself for all its pages', async () => {
    assert.equal(await textOf('/_expo/app.js'), 'code');
    assert.equal(await textOf('/'), 'the app');
    assert.equal(await textOf('/listen/some-episode'), 'the app');
  });

  it('does not give the dictionary away', async () => {
    assert.equal(await textOf('/12.json'), 'the app');
  });

  it('is still a server that asks to log in', async () => {
    assert.equal((await server.send('POST', '/words', { body: { words: [] } })).status, 401);
    assert.equal((await server.send('GET', '/podcast/stage', { token: 'wrong' })).status, 401);
    assert.equal((await server.send('GET', '/audio/1/wrong')).status >= 400, true);
    const body = { email: SECRETS.OWNER_EMAIL, password: 'a long password', stay: false };
    assert.equal((await server.send('POST', '/signup', { body })).status, 200);
  });
});

it('the real server does not give the app', async () => {
  const server = start({});
  assert.equal((await server.send('GET', '/')).status, 401);
  await server.stop();
});
