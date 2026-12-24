/** Pages with pictures have few words, but a page that is only a picture has none. */
const LETTERS_PER_PAGE = 20;

const OFTEN = 3;

/** The texts of the pages, without what is the same on several: a stamp of a library, for example. */
export function ownTexts(texts: string[]): string[] {
  const names = texts.map((text) => text.replace(/\P{L}/gu, ''));
  const counts = new Map<string, number>();
  for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1);
  return texts.map((text, index) => (counts.get(names[index]!)! >= OFTEN ? '' : text));
}

/** Whether the words of a book can be read, or its pages are pictures from a scanner. */
export function hasText(texts: string[], pages: number): boolean {
  const letters = texts.join('').match(/\p{Script=Latin}/gu)?.length ?? 0;
  return letters > 0 && letters / pages >= LETTERS_PER_PAGE;
}
