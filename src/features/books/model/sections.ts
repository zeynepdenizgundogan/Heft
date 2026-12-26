import type { BookPart } from '@/data';

import { textOf } from './textOf';

/** Some parts of a book: from `start` up to `end`, which is not in it. */
export interface Section {
  start: number;
  end: number;
}

/** In letters. Only a few sections are on the screen at once, and this many letters are still fast. */
const LONG = 6000;
/** A page that stays as it was printed is a large picture. It counts as many letters. */
const PRINTED = 2000;

/** Divides a book at its chapters. A long chapter is divided where a page begins. */
export function sectionsOf(parts: BookPart[]): Section[] {
  const sections: Section[] = [{ start: 0, end: parts.length }];
  let letters = 0;
  for (const [index, part] of parts.entries()) {
    const isChapter = part.kind === 'heading' && letters > 0;
    const isLong = letters > LONG && part.page > parts[index - 1]!.page;
    if (isChapter || isLong) {
      sections.at(-1)!.end = index;
      sections.push({ start: index, end: parts.length });
      letters = 0;
    }
    if (part.kind === 'text') letters += part.text.length;
    if (part.kind === 'picture' && part.lines) letters += Math.max(PRINTED, textOf(part).length);
  }
  return sections;
}

export const sectionAt = (sections: Section[], part: number): number =>
  Math.max(0, sections.findLastIndex(({ start }) => start <= part));
