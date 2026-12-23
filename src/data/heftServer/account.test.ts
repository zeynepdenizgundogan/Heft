import type { PreferencesRepository } from '../types';
import { createAccount } from './account';
import { createAsk, SERVER } from './ask';
import { createSessionStore } from './sessionStore';
import * as native from './temporarySession';

const ada = { email: 'ada@example.com', token: 'a1' };

it('logs in with the email as it was meant, and keeps the password out of the address', async () => {
  const request = jest.fn(async () => ({ ok: true, json: async () => ({ token: 'a1' }) }));
  const account = createAccount(createAsk(request as unknown as typeof fetch));
  const credentials = { email: ' ada@example.com ', password: 'grüner Zug im Mai', stay: true };
  expect(await account.logIn(credentials)).toEqual(ada);
  expect(request).toHaveBeenCalledWith(`${SERVER}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"email":"ada@example.com","password":"grüner Zug im Mai","stay":true}',
    signal: undefined,
  });
});

it('passes on why the server said no', async () => {
  const request = async () => ({ ok: false, json: async () => ({ problem: 'closed' }) });
  const account = createAccount(createAsk(request as unknown as typeof fetch));
  const signUp = account.signUp({ email: 'x', password: 'y', stay: false });
  await expect(signUp).rejects.toMatchObject({ problem: 'closed' });
});

describe('session store', () => {
  let kept: unknown;
  const preferences = {
    load: async () => ({ session: kept }),
    set: async (_key: string, value: unknown) => {
      kept = value;
    },
  } as unknown as PreferencesRepository;
  const store = createSessionStore(preferences);
  beforeEach(() => {
    kept = null;
    native.temporarySession.set(null);
  });

  it('writes the session to this device only when asked to stay signed in', async () => {
    await store.keep(ada, false);
    expect(kept).toBeNull();
    expect(await store.load()).toEqual(ada);
    // Closing the app empties its memory.
    native.temporarySession.set(null);
    expect(await store.load()).toBeNull();

    await store.keep(ada, true);
    native.temporarySession.set(null);
    expect(await store.load()).toEqual(ada);
  });

  it('forgets a session wherever it is, but not a newer one from another tab', async () => {
    await store.keep(ada, true);
    await store.keep(ada, false);
    await store.forget({ ...ada, token: 'older' });
    expect(await store.load()).toEqual(ada);
    await store.forget(ada);
    expect(await store.load()).toBeNull();
  });
});
