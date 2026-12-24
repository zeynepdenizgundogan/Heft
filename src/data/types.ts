import type { Mark, SentenceRepository } from './notebookTypes';

/** Its content never changes. A corrected word, or one that comes back, gets a new id. */
export interface SavedWord {
  id: string;
  /** What the user studies, with the article for nouns: "der Bahnhof", "gehen". */
  word: string;
  meaning: string;
  /** The sentence the word was tapped in. Empty for newer words: their `details` have sentences. */
  sentence: string;
  textId: string;
  /** Milliseconds since 1970. */
  createdAt: number;
  /** What the dictionary says. Missing when the word was saved without internet. */
  details?: WordDetails;
  /** What the user wrote about it. */
  notes?: string;
  /** Where the user gave it a color. */
  marks?: Mark[];
}

/** One meaning of a word, from the dictionary. */
export interface WordSense {
  meaning: string;
  /** What it needs, such as "reflexive", "dative" and "auf + accusative". Missing if not known. */
  grammar?: string[];
  example?: { german: string; english: string };
}

/** `kind` is the part of speech, such as "verb". */
export interface DictionaryEntry {
  kind: string;
  senses: WordSense[];
}

/** Base forms, such as "anrufen" and "Bahnhof". */
export type Dictionary = Record<string, DictionaryEntry[]>;

export interface WordDetails extends DictionaryEntry {
  /** For a preposition, the word that needs it in the sentence: "denken an + accusative". */
  usedWith?: string;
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

/** A podcast episode the user has prepared. */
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
  /** When that was, in milliseconds since 1970. 0 is never. */
  listenedAt: number;
  source: string;
  license: string;
  visibility: Visibility;
}

export interface ListedEpisode extends Episode {
  /** Whether its transcript is here. If not, Heft's server has it. */
  hasTranscript: boolean;
  /** Whether its audio is here. If not, it plays from the internet. */
  onDevice: boolean;
}

/** Who is logged in to Heft's server on this device. */
export interface Session {
  email: string;
  /** Opens the server, and nothing else. */
  token: string;
}

/** What this device had in common with Heft's server when it last asked. */
export interface Synced {
  revision: number;
  /** The ids of words, sentences and episodes. */
  items: string[];
  /** Ids we sent without getting an answer. The server may have them or not. */
  sending: string[];
  /** The `listenedAt` of each episode. */
  positions: Record<string, number>;
  /** What it asked for. An older version of Heft did not know every kind. */
  kinds?: string[];
}

/** Page by page, or all below each other. */
export type BookView = 'pages' | 'scroll';

export interface Preferences {
  lastReadTextId: string | null;
  lastEpisodeId: string | null;
  readerFontSize: number;
  bookView: BookView;
  /** Only kept when the user chose to stay signed in. */
  session: Session | null;
  synced: Synced | null;
}

export const DEFAULT_PREFERENCES: Preferences = {
  lastReadTextId: null,
  lastEpisodeId: null,
  readerFontSize: 19,
  bookView: 'pages',
  session: null,
  synced: null,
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
  /** Newest first. */
  list(): Promise<ListedEpisode[]>;
  /** Lists an episode whose transcript is still on Heft's server, unless it is already listed. */
  put(episode: Episode): Promise<void>;
  /** Keeps the episode and its transcript, or nothing at all. */
  add(episode: Episode, transcript: Transcript): Promise<void>;
  /** These two do nothing when the episode was deleted meanwhile. */
  addTranscript(id: string, transcript: Transcript): Promise<void>;
  addAudio(id: string, audio: ArrayBuffer): Promise<void>;
  transcript(id: string): Promise<Transcript | null>;
  audio(id: string): Promise<ArrayBuffer | null>;
  openAudio(id: string): Promise<EpisodeAudio | null>;
  /** `at` is the time of listening. An older place than the one we know is ignored. */
  setPosition(id: string, seconds: number, at: number): Promise<void>;
  /** Makes room on this device. The episode and its transcript stay. */
  removeAudio(id: string): Promise<void>;
  remove(id: string): Promise<void>;
}

export interface Repositories {
  words: WordRepository;
  sentences: SentenceRepository;
  episodes: EpisodeRepository;
  preferences: PreferencesRepository;
}

export * from './bookTypes';
export * from './notebookTypes';
export * from './serverTypes';
