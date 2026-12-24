import type { BookPart } from '@/data';
import { countWords } from '@/shared/lib/word';

import { joinLines } from './joinLines';
import { isApart, isLarge, usualHeight, usualStep, type Line } from './lines';
import type { Run } from './printedPage';

interface PlacedPicture {
  /** Its number among all pictures of the book. */
  picture: number;
  /** In widths of the page. */
  top: number;
  height: number;
  /** In pixels. */
  size: { width: number; height: number };
}

export interface ReadPage {
  lines: Line[];
  pictures: PlacedPicture[];
  /** The page stays as it was printed, as this picture. */
  printed?: { picture: number; size: { width: number; height: number }; runs: Run[] };
}

const ENDS_SENTENCE = /[.!?:…]["“”»«‹›‘’')]*$/;
const OTHER_SIZE = 1.15;
/** No paragraph is longer. Where the end of one was not seen, a long text would be slow. */
const MOST_LINES = 60;
/** In heights of the letters. */
const INDENT = 0.5;
/** Lines that start this near to each other are in the same column. In widths of the page. */
const COLUMN = 0.1;

/** Makes the titles, paragraphs and pictures of a book from the lines of its pages. */
export function makeParts(pages: ReadPage[]): BookPart[] {
  // The letters of an exercise say nothing about those of a story.
  const stories = pages.filter(({ printed }) => !printed);
  const all = stories.flatMap(({ lines }) => lines);
  const usual = usualHeight(all);
  const step = usualStep(stories);
  const width = usualWidth(all);
  const parts: (Extract<BookPart, { kind: 'picture' }> | OpenText)[] = [];
  let text: OpenText | null = null;

  for (const [page, { lines, pictures, printed }] of pages.entries()) {
    if (printed) {
      parts.push({ page, kind: 'picture', picture: printed.picture, ...printed.size, lines: printed.runs });
      text = null;
      continue;
    }
    const waiting = pictures.toSorted((a, b) => a.top - b.top);
    const show = ({ picture, size }: PlacedPicture) => parts.push({ page, kind: 'picture', picture, ...size });
    /** Something is between this line and the one before. */
    let apart = true;
    for (const [index, line] of lines.entries()) {
      while (waiting[0] && waiting[0].top + waiting[0].height / 2 < line.bottom) {
        show(waiting.shift()!);
        apart = true;
      }
      const kind = isLarge(line, usual) ? 'heading' : 'text';
      const same = text?.kind === kind && !isOtherSize(text.last, line);
      const goesOn: boolean =
        same && (apart ? kind === 'text' && continues(text!, line, lines[index + 1], width) : !startsNew(text!, line, step));
      if (!goesOn) {
        text = { page, kind, lines: [], turns: [], last: line, edge: 0 };
        parts.push(text);
      } else if ((text!.turns.at(-1) ?? text!).page !== page) {
        text!.turns.push({ page, word: countWords(joinLines(text!.lines)) });
      }
      text!.lines.push(line.text);
      text!.last = line;
      text!.edge = Math.max(...lines.filter(({ left }) => Math.abs(left - line.left) < COLUMN).map(({ right }) => right));
      apart = false;
    }
    waiting.forEach(show);
  }
  return parts.map((part) => {
    if (part.kind === 'picture') return part;
    const { page, kind, lines, turns } = part;
    const text = joinLines(lines);
    return kind === 'text' && turns.length > 0 ? { page, kind, text, turns } : { page, kind, text };
  });
}

/** A title or paragraph that may go on. */
interface OpenText {
  page: number;
  kind: 'text' | 'heading';
  lines: string[];
  turns: { page: number; word: number }[];
  last: Line;
  /** Where the longest lines around the last one end. */
  edge: number;
}

const isOtherSize = (a: Line, b: Line) => Math.max(a.height, b.height) > Math.min(a.height, b.height) * OTHER_SIZE;

const isIndented = (line: Line, other: Line) => line.left - other.left > line.height * INDENT;

/** Whether the first word of `next` could have been in the line before. */
function hadRoom(last: Line, edge: number, next: Line): boolean {
  const letter = (next.right - next.left) / next.text.length;
  const [word = ''] = next.text.split(' ');
  return last.right + (word.length + 2) * letter < edge;
}

function startsNew({ kind, lines, last, edge }: OpenText, line: Line, step: number): boolean {
  if (kind === 'heading') return line.bottom - last.bottom > line.height * 2;
  if (isApart(last, line, step)) return true;
  if (!ENDS_SENTENCE.test(last.text)) return false;
  return (line.bottom > last.bottom && isIndented(line, last)) || hadRoom(last, edge, line) || lines.length > MOST_LINES;
}

/** Whether a paragraph goes on after a picture or on the next page. */
function continues({ last, edge }: OpenText, line: Line, after: Line | undefined, width: number): boolean {
  if (ENDS_SENTENCE.test(last.text) || (after && isIndented(line, after))) return false;
  // A page with one short line does not show how wide the others are.
  return /^\p{Ll}/u.test(line.text) || !hadRoom(last, Math.max(edge, last.left + width), line);
}

/** Most lines are not wider than this. */
function usualWidth(lines: Line[]): number {
  const widths = lines.map(({ left, right }) => right - left).sort((a, b) => a - b);
  return widths[Math.floor(widths.length * 0.8)] ?? 0;
}
