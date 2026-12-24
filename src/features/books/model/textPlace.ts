/** A place in a book that does not depend on the size of the screen or of the text. */
export interface TextPlace {
  part: number;
  /** Which word of the part, from 0. */
  word: number;
}
