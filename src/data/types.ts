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

export interface Preferences {
  lastReadTextId: string | null;
  readerFontSize: number;
}

export const DEFAULT_PREFERENCES: Preferences = { lastReadTextId: null, readerFontSize: 19 };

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

export interface Repositories {
  words: WordRepository;
  preferences: PreferencesRepository;
}
