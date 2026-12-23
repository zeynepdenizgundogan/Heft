/** Matches one word, including umlauts, Turkish letters, hyphens and apostrophes: "E-Mail". */
export const WORD = /[\p{L}\p{M}]+(?:[-'’][\p{L}\p{M}]+)*/gu;

export function countWords(text: string): number {
  return text.match(WORD)?.length ?? 0;
}
