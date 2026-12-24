/** Pages of a textbook that would make no sense as one text below another: exercises, tables and columns. */
import type { Paragraph } from '@/features/reader';

import type { Line, Piece } from './lines';

/** Words next to each other, without the wide room between two columns. */
export type Run = Line;

/** All in heights of the letters. */
const JOINED = 1.2;
const SPACE = 0.15;
const COLUMN = 1.2;
const WIDE = 2.5;
/** In widths of the page. */
const SAME_LEFT = 0.01;

const LEAST_ROWS = 3;
/** A few words that are explained in the margin of a story are less. */
const LEAST_SHARE = 0.2;
const LEAST_GAPS = 2;
/** "______" and "........", but not "Kapitel 1 ........ 7" in a table of contents. */
const GAP = /_{3,}|\.{5,}|…{3,}/;
const PAGE_AT_END = /[.…_]\s*\d+$/;

const isSameRow = (a: Run, b: Run) => Math.abs(a.bottom - b.bottom) < Math.max(a.height, b.height) / 2;

export function runsOf(pieces: Piece[]): Run[] {
  const runs: Run[] = [];
  for (const { text, left, right, bottom, height } of pieces) {
    if (text.trim() === '') continue;
    const piece = { text, left, right, bottom, height };
    const last = runs.at(-1);
    const blank = last ? left - last.right : 0;
    if (last && isSameRow(last, piece) && blank < JOINED * height && blank > -height) {
      const isApart = blank > SPACE * height && !/\s$/.test(last.text) && !/^\s/.test(text);
      last.text += (isApart ? ' ' : '') + text;
      last.right = Math.max(last.right, right);
    } else runs.push(piece);
  }
  return runs.map((run) => ({ ...run, text: run.text.trim() }));
}

/** The columns of a scanned page are often not level. */
const isBeside = (a: Run, b: Run) =>
  b.left > a.right && Math.abs(a.bottom - b.bottom) < Math.max(a.height, b.height) * 1.1;

const hasWord = ({ text }: Run) => /\p{L}{2}/u.test(text);

/** Whether the page has columns or gaps to write in. */
export function isPrinted(runs: Run[]): boolean {
  const hasGap = (run: Run) =>
    GAP.test(run.text) &&
    !PAGE_AT_END.test(run.text) &&
    !runs.some((other) => other.left > run.left && isSameRow(other, run) && /^\d+$/.test(other.text));
  if (runs.filter(hasGap).length >= LEAST_GAPS) return true;

  const words = runs.filter(hasWord);
  const pairs = words.flatMap((run) => {
    const [next] = words.filter((other) => isBeside(run, other)).sort((a, b) => a.left - b.left);
    return next ? [{ run, next, blank: (next.left - run.right) / run.height }] : [];
  });
  const isAligned = ({ next }: (typeof pairs)[number]) =>
    pairs.filter((other) => Math.abs(other.next.left - next.left) < SAME_LEFT).length >= LEAST_ROWS;
  const apart = pairs.filter((pair) => pair.blank > WIDE || (pair.blank > COLUMN && isAligned(pair)));
  // One line of a note is next to two of the story.
  const rows = Math.min(rowsOf(apart.map(({ run }) => run)), rowsOf(apart.map(({ next }) => next)));
  return rows >= LEAST_ROWS && rows >= rowsOf(runs) * LEAST_SHARE;
}

/** How many lines are below each other. */
function rowsOf(runs: Run[]): number {
  const sorted = runs.toSorted((a, b) => a.bottom - b.bottom);
  let last: Run | null = null;
  let rows = 0;
  for (const run of sorted) {
    if (last && isSameRow(last, run)) continue;
    last = run;
    rows += 1;
  }
  return rows;
}

/** The tokens of each line of a printed page, and which ones they are. */
export function inLines(tokens: Paragraph): { text: string; token: number }[][] {
  const lines: { text: string; token: number }[][] = [[]];
  for (const [token, { text }] of tokens.entries()) {
    for (const [index, piece] of text.split('\n').entries()) {
      if (index > 0) lines.push([]);
      if (piece !== '') lines.at(-1)!.push({ text: piece, token });
    }
  }
  return lines;
}
