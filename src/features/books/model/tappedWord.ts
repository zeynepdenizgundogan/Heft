import type { Paragraph } from '@/features/reader';

export interface TappedWord {
  /** Its place in the parts of the book. */
  part: number;
  /** The words of that part, and which one it is. */
  tokens: Paragraph;
  token: number;
}
