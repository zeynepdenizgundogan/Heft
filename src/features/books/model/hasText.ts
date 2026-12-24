/** Pages with pictures have few words, but a page that is only a picture has none. */
const LETTERS_PER_PAGE = 20;

/** Whether the words of a book can be read, or its pages are pictures from a scanner. */
export function hasText(texts: string[], pages: number): boolean {
  const letters = texts.join('').match(/\p{Script=Latin}/gu)?.length ?? 0;
  return letters > 0 && letters / pages >= LETTERS_PER_PAGE;
}
