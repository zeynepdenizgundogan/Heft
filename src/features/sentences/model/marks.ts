import type { Mark, MarkColor, TextPoint, TextRange } from '@/data';
import { countWords, WORD } from '@/shared/lib/word';

/** A colored piece of one part. */
export interface PartMark {
  start: number;
  end: number;
  color: MarkColor;
}

export type Place = Omit<Mark, 'color'>;

const isSame = (a: TextPoint, b: TextPoint) => a.part === b.part && a.offset === b.offset;

/** The word around `offset`, if it is inside of one. */
function wordAround(text: string, offset: number): [number, number] | undefined {
  for (const { index, 0: word } of text.matchAll(WORD)) {
    if (index < offset && offset < index + word.length) return [index, index + word.length];
  }
}

/** What each part has inside the range. */
function piecesIn({ start, end }: TextRange, parts: string[]): string[] {
  return parts
    .slice(start.part, end.part + 1)
    .map((text, index) =>
      text.slice(
        index === 0 ? start.offset : 0,
        start.part + index === end.part ? end.offset : undefined,
      ),
    );
}

/** A picture is a part without text. */
export const textIn = (range: TextRange, parts: string[]): string =>
  piecesIn(range, parts).filter(Boolean).join(' ');

/** Makes whole words of what a finger marked, without spaces around it. Null when it has no word. */
export function snapToWords({ start, end }: TextRange, parts: string[]): TextRange | null {
  const from = { ...start, offset: wordAround(parts[start.part] ?? '', start.offset)?.[0] ?? start.offset };
  const to = { ...end, offset: wordAround(parts[end.part] ?? '', end.offset)?.[1] ?? end.offset };
  const pieces = piecesIn({ start: from, end: to }, parts);
  const first = pieces.findIndex((piece) => piece.trim() !== '');
  const last = pieces.findLastIndex((piece) => piece.trim() !== '');
  if (countWords(pieces.join(' ')) === 0) return null;
  const offsetOf = (index: number) => (index === 0 ? from.offset : 0);
  return {
    start: { part: from.part + first, offset: offsetOf(first) + pieces[first]!.search(/\S/) },
    end: { part: from.part + last, offset: offsetOf(last) + pieces[last]!.trimEnd().length },
  };
}

/** The colored pieces of each part that has any. */
export function marksByPart(marks: Mark[]): Map<number, PartMark[]> {
  const parts = new Map<number, PartMark[]>();
  for (const { start, end, color } of marks) {
    for (let part = start.part; part <= end.part; part++) {
      const piece = {
        start: part === start.part ? start.offset : 0,
        end: part === end.part ? end.offset : Infinity,
        color,
      };
      parts.set(part, [...(parts.get(part) ?? []), piece]);
    }
  }
  return new Map([...parts].sort(([a], [b]) => a - b));
}

/** The color from `start` to `end`: that of the shortest mark, and of the first one when they are equal. */
export function colorOf(marks: PartMark[] = [], start: number, end: number): MarkColor | undefined {
  const covering = marks.filter((mark) => mark.start < end && start < mark.end);
  return covering.sort((a, b) => a.end - a.start - (b.end - b.start))[0]?.color;
}

const isAt = (place: Place) => (mark: Mark) =>
  mark.textId === place.textId && isSame(mark.start, place.start);

export const markAt = (marks: Mark[] = [], place: Place): Mark | undefined => marks.find(isAt(place));

/** The marks of a word after the user picked a color at this place, or none. */
export function withMark(marks: Mark[] = [], place: Place, color: MarkColor | null): Mark[] | undefined {
  const all = marks.flatMap((mark) => (!isAt(place)(mark) ? [mark] : color ? [{ ...place, color }] : []));
  if (color && !markAt(marks, place)) all.push({ ...place, color });
  return all.length > 0 ? all : undefined;
}
