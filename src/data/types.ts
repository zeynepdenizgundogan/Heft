export interface SavedWord {
  id: string;
  /** What the user studies, with the article for nouns: "der Bahnhof", "gehen". */
  word: string;
  meaning: string;
  /** The sentence the word was tapped in. */
  sentence: string;
  textId: string;
  /** Milliseconds since 1970. */
  createdAt: number;
}

/** `personal` content must never go into a store build. */
export type Visibility = 'personal' | 'distributable';

/** Maps a word as it appears in the text to its dictionary form and meaning. */
export type Glossary = Record<string, { word: string; meaning: string }>;

export interface ContentItem {
  id: string;
  title: string;
  /** Language level, such as "B1". */
  level: string | null;
  body: string;
  glossary: Glossary;
  source: string;
  license: string;
  visibility: Visibility;
}

/** One sentence of a transcript. Times are seconds from the start of the audio. */
export interface Sentence {
  start: number;
  end: number;
  text: string;
}

export interface Transcript {
  sentences: Sentence[];
  glossary: Glossary;
}

/** A podcast episode on this device. */
export interface Episode {
  id: string;
  title: string;
  podcast: string;
  /** The day it came out, such as "2026-12-19". */
  date: string | null;
  seconds: number | null;
  /** The podcast's feed and the episode's id in it. */
  feed: string;
  feedId: string;
  /** Milliseconds since 1970. */
  addedAt: number;
  /** Where the user stopped listening, in seconds. */
  position: number;
  source: string;
  license: string;
  visibility: Visibility;
}

/** Who is logged in to Heft's server on this device. */
export interface Session {
  email: string;
  /** Opens the server, and nothing else. */
  token: string;
}

export interface Preferences {
  lastReadTextId: string | null;
  lastEpisodeId: string | null;
  readerFontSize: number;
  /** Only kept when the user chose to stay signed in. */
  session: Session | null;
}

export const DEFAULT_PREFERENCES: Preferences = {
  lastReadTextId: null,
  lastEpisodeId: null,
  readerFontSize: 19,
  session: null,
};

export interface WordRepository {
  /** Newest first. */
  list(limit?: number): Promise<SavedWord[]>;
  /** Adds the word, or replaces the one with the same id. */
  put(word: SavedWord): Promise<void>;
  remove(id: string): Promise<void>;
}

export interface PreferencesRepository {
  load(): Promise<Preferences>;
  set<K extends keyof Preferences>(key: K, value: Preferences[K]): Promise<void>;
}

export interface EpisodeAudio {
  /** An address the audio player can open. */
  uri: string;
  /** Frees the memory behind the address. */
  close(): void;
}

export interface EpisodeRepository {
  /** Newest on this device first. */
  list(): Promise<Episode[]>;
  /** Keeps the episode, its transcript and its audio, or nothing at all. */
  add(episode: Episode, transcript: Transcript, audio: ArrayBuffer): Promise<void>;
  transcript(id: string): Promise<Transcript | null>;
  openAudio(id: string): Promise<EpisodeAudio | null>;
  setPosition(id: string, seconds: number): Promise<void>;
  remove(id: string): Promise<void>;
}

export interface Repositories {
  words: WordRepository;
  episodes: EpisodeRepository;
  preferences: PreferencesRepository;
}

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
