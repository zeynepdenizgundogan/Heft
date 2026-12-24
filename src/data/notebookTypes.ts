/** What the user marked in a text and keeps in the notebook. */

export const MARK_COLORS = ['yellow', 'green', 'blue', 'red', 'purple'] as const;
export type MarkColor = (typeof MARK_COLORS)[number];

/** `part` is a paragraph of a text or a sentence of a transcript. `offset` counts its characters. */
export interface TextPoint {
  part: number;
  offset: number;
}

/** From the first character to just after the last one. */
export interface TextRange {
  start: TextPoint;
  end: TextPoint;
}

/** A colored place in a text or an episode. */
export interface Mark extends TextRange {
  textId: string;
  color: MarkColor;
}

/** As much of a text as the user wanted to keep. Its content never changes, as with a word. */
export interface SavedSentence {
  id: string;
  text: string;
  /** The title of the text or episode. It stays when that is deleted. */
  from: string;
  mark: Mark;
  /** What the user wrote about it. */
  notes?: string;
  /** Milliseconds since 1970. */
  createdAt: number;
}

export interface SentenceRepository {
  /** Newest first. */
  list(): Promise<SavedSentence[]>;
  put(sentence: SavedSentence): Promise<void>;
  remove(id: string): Promise<void>;
}
