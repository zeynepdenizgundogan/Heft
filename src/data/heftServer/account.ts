import type { Account, Credentials, Session } from '../types';
import type { Ask } from './ask';

export function createAccount(ask: Ask): Account {
  async function enter(path: string, credentials: Credentials): Promise<Session> {
    const email = credentials.email.trim();
    const { token } = await ask<{ token: string }>(path, { post: { ...credentials, email } });
    return { email, token };
  }
  return {
    signUp: (credentials) => enter('/signup', credentials),
    logIn: (credentials) => enter('/login', credentials),
    logOut: ({ token }) => ask('/logout', { token, post: {} }),
  };
}
