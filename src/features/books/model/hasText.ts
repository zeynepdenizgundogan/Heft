/** Pages with pictures have few words, but a page that is only a picture has none. */
const LETTERS_PER_PAGE = 20;

/** Whether the words of a book can be read, or its pages are pictures from a scanner. */
export function hasText(pages: string[]): boolean {
  const letters = pages.join('').match(/\p{Script=Latin}/gu)?.length ?? 0;
  return letters > 0 && letters / pages.length >= LETTERS_PER_PAGE;
}
