import { DurableObject } from 'cloudflare:workers';

import { hashPassword, randomHex, same, sha256 } from './password';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const STAY_DAYS = 400;
/** The app forgets such a session when it is closed. This is for an app that stays open. */
const VISIT_DAYS = 7;
const MAX_TRIES = 10;
const TRIES_WINDOW = 15 * MINUTE;
const MIN_PASSWORD = 10;
const MAX_PASSWORD = 200;

export interface Env {
  ACCOUNT: DurableObjectNamespace<Account>;
  ORIGINS: string;
  /** Secrets. Missing until they are typed into Cloudflare's dashboard. */
  OWNER_EMAIL?: string;
  HF_TOKEN?: string;
  /** Set to a new text to let the owner sign up again, for example after forgetting the password. */
  SIGN_UP_AGAIN?: string;
}

export interface Credentials {
  email: string;
  password: string;
  /** Stay signed in after the app is closed. */
  stay: boolean;
}

export type SignInProblem = 'closed' | 'notOwner' | 'weak' | 'wrong' | 'wait';
export type SignIn = { token: string } | { problem: SignInProblem };

type Owner = { salt: string; hash: string; again: string };

/** The owner's account and the devices that are signed in. There is only one of it. */
export class Account extends DurableObject<Env> {
  private sql = this.ctx.storage.sql;

  constructor(state: DurableObjectState, env: Env) {
    super(state, env);
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS owner (id INTEGER PRIMARY KEY CHECK (id = 1), salt TEXT, hash TEXT, again TEXT);
      CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, until INTEGER);
      CREATE TABLE IF NOT EXISTS tries (visitor TEXT PRIMARY KEY, count INTEGER, since INTEGER);
    `);
  }

  async signUp({ email, password, stay }: Credentials, visitor: string): Promise<SignIn> {
    if (!this.mayTry(visitor)) return { problem: 'wait' };
    const again = this.env.SIGN_UP_AGAIN ?? '';
    if (!this.isOpen(again)) return { problem: 'closed' };
    if (!this.isOwner(email)) return { problem: 'notOwner' };
    if (password.length < MIN_PASSWORD || password.length > MAX_PASSWORD) return { problem: 'weak' };

    const salt = randomHex(16);
    const hash = await hashPassword(password, salt);
    // Somebody else may have signed up while the password was hashed.
    if (!this.isOpen(again)) return { problem: 'closed' };
    this.sql.exec('INSERT OR REPLACE INTO owner VALUES (1, ?, ?, ?)', salt, hash, again);
    this.sql.exec('DELETE FROM sessions');
    return this.newSession(stay, visitor);
  }

  async logIn({ email, password, stay }: Credentials, visitor: string): Promise<SignIn> {
    if (!this.mayTry(visitor)) return { problem: 'wait' };
    const owner = this.owner();
    if (!owner || password.length > MAX_PASSWORD) return { problem: 'wrong' };
    const right = same(await hashPassword(password, owner.salt), owner.hash);
    return right && this.isOwner(email) ? this.newSession(stay, visitor) : { problem: 'wrong' };
  }

  async logOut(token: string): Promise<void> {
    this.sql.exec('DELETE FROM sessions WHERE hash = ?', await sha256(token));
  }

  async isSignedIn(token: string): Promise<boolean> {
    const hash = await sha256(token);
    const found = this.sql.exec('SELECT 1 FROM sessions WHERE hash = ? AND until > ?', hash, Date.now());
    return found.toArray().length > 0;
  }

  /** Only a hash of the token is kept, so the database alone does not let anybody in. */
  private async newSession(stay: boolean, visitor: string): Promise<SignIn> {
    const token = randomHex(32);
    const hash = await sha256(token);
    const now = Date.now();
    this.sql.exec('DELETE FROM sessions WHERE until <= ?', now);
    this.sql.exec('INSERT INTO sessions VALUES (?, ?)', hash, now + (stay ? STAY_DAYS : VISIT_DAYS) * DAY);
    this.sql.exec('DELETE FROM tries WHERE visitor = ?', visitor);
    return { token };
  }

  private owner(): Owner | undefined {
    return this.sql.exec<Owner>('SELECT salt, hash, again FROM owner').toArray()[0];
  }

  private isOpen(again: string): boolean {
    const owner = this.owner();
    return !owner || (again !== '' && again !== owner.again);
  }

  private isOwner(email: string): boolean {
    const plain = (text: string) => text.trim().toLowerCase();
    return plain(email) === plain(this.env.OWNER_EMAIL ?? '');
  }

  /** Stops guessing: a visitor gets a few tries, then has to wait. */
  private mayTry(visitor: string): boolean {
    const now = Date.now();
    this.sql.exec('DELETE FROM tries WHERE since <= ?', now - TRIES_WINDOW);
    this.sql.exec(
      'INSERT INTO tries VALUES (?, 1, ?) ON CONFLICT (visitor) DO UPDATE SET count = count + 1',
      visitor,
      now,
    );
    const { count } = this.sql
      .exec<{ count: number }>('SELECT count FROM tries WHERE visitor = ?', visitor)
      .one();
    return count <= MAX_TRIES;
  }
}
