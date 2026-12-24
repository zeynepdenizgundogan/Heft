/** The server used to keep the audio of episodes. It is deleted, and the transcripts stay. */
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { startServer } from './run.mjs';

const secrets = { OWNER_EMAIL: 'owner@example.com', HF_TOKEN: 'hf_secret' };
const MB = 1024 * 1024;

/** Stands in for the server of before, with the same storage. */
const BEFORE = `
  import { DurableObject } from 'cloudflare:workers';
  export class Account extends DurableObject {}
  export class Notebook extends DurableObject {}
  export class EpisodeFiles extends DurableObject {
    async fetch(request) {
      const { sql } = this.ctx.storage;
      if (request.method === 'POST') {
        sql.exec('CREATE TABLE files (name TEXT PRIMARY KEY, data BLOB)');
        sql.exec('INSERT INTO files VALUES (?, ?)', 'transcript', new TextEncoder().encode('{"transcript":1,"size":2}').buffer);
        for (let part = 0; part < 5; part++) sql.exec('INSERT INTO files VALUES (?, ?)', String(part), new ArrayBuffer(${MB}));
      }
      const names = sql.exec('SELECT name FROM files ORDER BY name').toArray().map(({ name }) => name);
      return Response.json({ names, size: sql.databaseSize });
    }
  }
  export default {
    fetch: (request, env) => env.EPISODE_FILES.get(env.EPISODE_FILES.idFromName('old')).fetch(request),
  };`;

test('deletes the audio at the next sync, and frees its room', async () => {
  const persist = await mkdtemp(join(tmpdir(), 'heft-'));
  const run = async (options, task) => {
    const server = startServer({ secrets, persist, ...options });
    try {
      return await task(server);
    } finally {
      await server.stop();
    }
  };
  const look = (method) => run({ script: BEFORE }, async ({ send }) => (await send(method, '/')).json());
  try {
    assert.ok((await look('POST')).size > 5 * MB);
    const body = { email: secrets.OWNER_EMAIL, password: 'grüner Zug im Mai' };
    const changes = { since: 0, added: [{ kind: 'episode', id: 'old', same: 'x', value: {} }], removed: [], positions: [] };
    const { token } = await run({}, async ({ send }) => (await send('POST', '/signup', { body })).json());
    // The first sync tells the server about the episode. After a restart it cleans up.
    for (let time = 0; time < 2; time++) {
      const sync = ({ send }) => send('POST', '/sync', { token, body: changes });
      assert.equal((await run({}, sync)).status, 200);
    }
    await run({}, async ({ send }) => {
      const transcript = await send('GET', '/episodes/old/transcript', { token });
      assert.deepEqual(await transcript.json(), { transcript: 1, size: 2 });
    });
    const after = await look('GET');
    assert.deepEqual(after.names, ['transcript']);
    assert.ok(after.size < MB, `${after.size} bytes`);
  } finally {
    await rm(persist, { recursive: true });
  }
});
