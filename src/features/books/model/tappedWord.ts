import type { Paragraph } from '@/features/reader';

export interface TappedWord {
  /** From 0. */
  page: number;
  /** The words of that page, and which one it is. */
  tokens: Paragraph;
  token: number;
}
