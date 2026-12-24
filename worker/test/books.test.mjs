import assert from 'node:assert/strict';
import { after, test } from 'node:test';

import { startServer } from './run.mjs';

const PIECE = 1_000_000;
const secrets = { OWNER_EMAIL: 'owner@example.com', HF_TOKEN: 'hf_secret' };
const stops = [];
after(() => Promise.all(stops.map((stop) => stop())));

async function start() {
  const server = startServer({ secrets });
  stops.push(server.stop);
  const body = { email: 'owner@example.com', password: 'grüner Zug im Mai' };
  const { token } = await (await server.send('POST', '/signup', { body })).json();
  const post = (path, body) => server.send('POST', path, { token, body });
  const list = async (places = []) => (await post('/books', { places })).json();
  return { ...server, token, post, list };
}

const book = (id, size, more = {}) => ({
  title: `Book ${id}`, pages: 3, size, addedAt: 1, ...more,
});
const bytes = (length, value) => new Uint8Array(length).fill(value);

test('a book goes up in pieces, comes down again, and is listed only when it is complete', async () => {
  const server = await start();
  assert.deepEqual((await server.list()).books, []);
  assert.equal((await server.post('/books/a', book('a', PIECE + 5))).status, 200);
  assert.equal((await server.post('/books/a/0', bytes(PIECE, 1))).status, 200);
  assert.deepEqual((await server.list()).books, []);
  assert.equal((await server.post('/books/a/1', bytes(5, 2))).status, 200);

  const { books, used, room } = await server.list();
  assert.deepEqual(books, [
    { id: 'a', title: 'Book a', pages: 3, size: PIECE + 5, addedAt: 1, page: 0, pageAt: 0 },
  ]);
  assert.equal(used, PIECE + 5);
  assert.ok(room > used);

  const piece = await server.send('GET', '/books/a/1', { token: server.token });
  assert.deepEqual(new Uint8Array(await piece.arrayBuffer()), bytes(5, 2));
});

test('a deleted book is gone, and its room is free again', async () => {
  const server = await start();
  await server.post('/books/a', book('a', 5));
  await server.post('/books/a/0', bytes(5, 1));
  assert.equal((await server.post('/books/a/delete', {})).status, 200);
  assert.deepEqual(await server.list([{ id: 'a', page: 2, at: 9 }]), { ...(await server.list()), books: [], used: 0 });
  assert.equal((await server.send('GET', '/books/a/0', { token: server.token })).status, 404);
  assert.equal((await server.post('/books/a/0', bytes(5, 1))).status, 404);
});

test('the last page that was read wins', async () => {
  const server = await start();
  await server.post('/books/a', book('a', 5));
  await server.post('/books/a/0', bytes(5, 1));
  await server.list([{ id: 'a', page: 2, at: 200 }]);
  const { books } = await server.list([{ id: 'a', page: 1, at: 100 }]);
  assert.deepEqual([books[0].page, books[0].pageAt], [2, 200]);
});

test('a book that does not fit is refused before it is sent', async () => {
  const server = await start();
  const { room } = await server.list();
  await server.post('/books/a', book('a', 5));
  await server.post('/books/a/0', bytes(5, 1));
  const answer = await server.post('/books/b', book('b', room));
  assert.equal(answer.status, 507);
  assert.equal((await answer.json()).problem, 'full');
  assert.equal((await server.post('/books/c', book('c', room - 5))).status, 200);
});

test('nonsense and strangers are refused', async () => {
  const server = await start();
  await server.post('/books/a', book('a', 5));
  assert.equal((await server.post('/books/a/0', bytes(6, 1))).status, 400);
  assert.equal((await server.post('/books/a/1', bytes(5, 1))).status, 400);
  assert.equal((await server.post('/books/b', { ...book('b', 5), size: 'big' })).status, 400);
  assert.equal((await server.post('/books/b', null)).status, 400);
  assert.equal((await server.post('/books', { places: [{ id: 'a' }] })).status, 400);
  assert.equal((await server.send('GET', '/books/a/0')).status, 401);
  assert.equal((await server.send('POST', '/books', { body: { places: [] } })).status, 401);
});

test('an upload that never finished takes no room for long', async () => {
  const server = await start();
  // The first try stopped halfway. The same book again starts from the beginning.
  await server.post('/books/a', book('a', PIECE + 5));
  await server.post('/books/a/0', bytes(PIECE, 1));
  assert.equal((await server.list()).used, PIECE + 5);
  await server.post('/books/b', book('b', 5, { addedAt: 2 }));
  assert.equal((await server.list()).used, 5);
});

test('a book that is there already is not sent again', async () => {
  const server = await start();
  const first = await server.post('/books/a', book('a', 5));
  assert.deepEqual(await first.json(), { complete: false });
  await server.post('/books/a/0', bytes(5, 1));
  const again = await server.post('/books/a', book('a', 5));
  assert.deepEqual(await again.json(), { complete: true });
  assert.equal((await server.list()).books.length, 1);
});

test('the word forms for making a glossary are only for the owner', async () => {
  const server = await start();
  assert.equal((await server.send('GET', '/forms')).status, 401);
  const answer = await server.send('GET', '/forms', { token: server.token });
  assert.equal(answer.status, 200);
  assert.equal(answer.headers.get('Content-Type'), 'application/json');
  assert.ok((await answer.json()).forms);
});
