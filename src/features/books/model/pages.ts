import type { BookPart } from '@/data';

import type { TextPlace } from './textPlace';

const turnsOf = (part: BookPart | undefined) => (part?.kind === 'text' ? (part.turns ?? []) : []);

/** The page of the PDF where a place is. */
export function pageOf(parts: BookPart[], { part, word }: TextPlace): number {
  const turn = turnsOf(parts[part]).findLast((one) => one.word <= word);
  return turn?.page ?? parts[part]?.page ?? 0;
}

/** Where a page starts. When there is nothing on it, that is the start of the last one before. */
export function startOf(parts: BookPart[], page: number): TextPlace {
  const starts = parts.flatMap((one, part) => [
    { page: one.page, place: { part, word: 0 } },
    ...turnsOf(one).map((turn) => ({ page: turn.page, place: { part, word: turn.word } })),
  ]);
  const last = starts.findLast((start) => start.page <= page)?.page;
  return starts.find((start) => start.page === last)?.place ?? { part: 0, word: 0 };
}
