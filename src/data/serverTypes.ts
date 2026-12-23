/** What the app knows about Heft's server and the podcast helper behind it. */
import type { Episode, SavedWord, Session, Transcript } from './types';

export interface Podcast {
  title: string;
  author: string;
  feed: string;
}

export interface FeedEpisode {
  id: string;
  title: string;
  date: string | null;
  seconds: number | null;
}

export interface HelperOptions {
  signal?: AbortSignal;
  /** Called when the helper was asleep and has to start first. That takes a few minutes. */
  onWaking?: () => void;
}

/**
 * Prepares podcast episodes on the owner's private helper (see `server/`). Its calls throw a
 * `ServerError`, or an `AbortError` after `signal` aborts.
 */
export interface PodcastHelper {
  find(session: Session, name: string, options?: HelperOptions): Promise<Podcast[]>;
  episodes(session: Session, feed: string, options?: HelperOptions): Promise<FeedEpisode[]>;
  audio(
    session: Session,
    feed: string,
    episodeId: string,
    options?: HelperOptions,
  ): Promise<ArrayBuffer>;
  /** The transcript of the audio that was sent last. Call `audio` first. */
  transcript(
    session: Session,
    feed: string,
    episodeId: string,
    options?: HelperOptions,
  ): Promise<Transcript>;
}

export type SharedItem =
  | { kind: 'word'; id: string; value: SavedWord }
  | { kind: 'episode'; id: string; value: Episode };

/** Two items of one kind with an equal `same` are the same thing, saved on two devices. */
export type NewItem = SharedItem & { same: string };

export interface SharedPosition {
  id: string;
  seconds: number;
  at: number;
}

export interface Changes {
  since: number;
  added: NewItem[];
  removed: string[];
  positions: SharedPosition[];
}

/** Everything that changed on the server after `Changes.since`, also what this device sent. */
export interface News {
  revision: number;
  added: SharedItem[];
  removed: string[];
  positions: SharedPosition[];
}

export interface EpisodeFiles {
  transcript: Transcript;
  audio: ArrayBuffer;
}

/** The words and episodes on Heft's server. Its calls throw a `ServerError`. */
export interface SharedNotebook {
  sync(session: Session, changes: Changes, signal?: AbortSignal): Promise<News>;
  upload(session: Session, id: string, files: EpisodeFiles, signal?: AbortSignal): Promise<void>;
  download(
    session: Session,
    id: string,
    options?: { signal?: AbortSignal; /** From 0 to 1. */ onProgress?: (share: number) => void },
  ): Promise<EpisodeFiles>;
}

export interface Credentials {
  email: string;
  password: string;
  /** Stay signed in after Heft is closed. */
  stay: boolean;
}

/** The owner's account on Heft's server. Its calls throw a `ServerError`. */
export interface Account {
  /** Works once. After that the account exists. */
  signUp(credentials: Credentials): Promise<Session>;
  logIn(credentials: Credentials): Promise<Session>;
  logOut(session: Session): Promise<void>;
}

export interface SessionStore {
  load(): Promise<Session | null>;
  /** Without `stay` the session is gone when Heft is closed. */
  keep(session: Session, stay: boolean): Promise<void>;
  /** Leaves a newer session alone, for example from another tab. */
  forget(session: Session): Promise<void>;
}

/** What Heft's server can answer instead of a result (see `worker/`), and what we find out here. */
export const SERVER_PROBLEMS = [
  'closed',
  'notOwner',
  'weak',
  'wrong',
  'wait',
  'notSetUp',
  'signedOut',
  'helperToken',
  'helperMissing',
  'helperRefused',
  'full',
  'gone',
  'asleep',
  'quota',
  'offline',
  /** `detail` may say what is wrong. */
  'other',
] as const;

export type ServerProblem = (typeof SERVER_PROBLEMS)[number];

export class ServerError extends Error {
  constructor(
    readonly problem: ServerProblem,
    /** For `quota`, the time until more is free, as "22:59". */
    readonly detail: string | null = null,
  ) {
    super(detail ?? problem);
    this.name = 'ServerError';
  }
}
