/** Pages of a textbook that would make no sense as one text below another: exercises, tables and columns. */
import type { Line, Piece } from './lines';

/** All in heights of the letters. */
const JOINED = 1.2;
const SPACE = 0.15;
const COLUMN = 1.2;
const WIDE = 2.5;
const SENTENCE = 15;
/** In widths of the page. */
const SAME_LEFT = 0.01;

const LEAST_ROWS = 3;
/** A few words that are explained below a story are less. */
const LEAST_SHARE = 1 / 3;
const LEAST_GAPS = 3;
/** "______" and "........", but not "Kapitel 1 ........ 7" in a table of contents. */
const GAP = /_{3,}|\.{5,}|…{3,}/;
const PAGE_AT_END = /[.…_]\s*\d+$/;

const isSameRow = (a: Line, b: Line) => Math.abs(a.bottom - b.bottom) < Math.max(a.height, b.height) / 2;

/** Words that are next to each other, without the wide room between two columns. */
export function runsOf(pieces: Piece[]): Line[] {
  const runs: Line[] = [];
  for (const { text, left, right, bottom, height, turned } of pieces) {
    if (text.trim() === '' || turned) continue;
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
const isBeside = (a: Line, b: Line) =>
  b.left > a.right && Math.abs(a.bottom - b.bottom) < Math.max(a.height, b.height) * 1.1;

/** A line of a story and a word that is explained next to it. */
function isNote(a: Line, b: Line): boolean {
  const [short, long] = [a.right - a.left, b.right - b.left].sort((one, other) => one - other) as [number, number];
  return long > SENTENCE * a.height && short < long / 2;
}

const hasWord = ({ text }: Line) => /\p{L}{2}/u.test(text);

/** Whether the page has columns or gaps to write in. `isDrawn` tells whether a line is drawn after a run. */
export function isPrinted(runs: Line[], isDrawn: (run: Line) => boolean = () => false): boolean {
  const leadsToNumber = (run: Line) =>
    PAGE_AT_END.test(run.text) ||
    runs.some((other) => other.left > run.left && isSameRow(other, run) && /^\d+$/.test(other.text));
  const hasGaps = (has: (run: Line) => boolean) =>
    runs.filter((run) => has(run) && !leadsToNumber(run)).length >= LEAST_GAPS;
  return hasGaps(({ text }) => GAP.test(text)) || hasColumns(runs) || hasGaps((run) => hasWord(run) && isDrawn(run));
}

function hasColumns(runs: Line[]): boolean {
  const words = runs.filter(hasWord);
  const pairs = words.flatMap((run) => {
    const [next] = words.filter((other) => isBeside(run, other)).sort((a, b) => a.left - b.left);
    return next && !isNote(run, next) ? [{ run, next, blank: (next.left - run.right) / run.height }] : [];
  });
  const isAligned = ({ next }: (typeof pairs)[number]) =>
    pairs.filter((other) => Math.abs(other.next.left - next.left) < SAME_LEFT).length >= LEAST_ROWS;
  const apart = pairs.filter((pair) => pair.blank > WIDE || (pair.blank > COLUMN && isAligned(pair)));
  // One line of a note is next to two of the story.
  const rows = Math.min(rowsOf(apart.map(({ run }) => run)), rowsOf(apart.map(({ next }) => next)));
  return rows >= LEAST_ROWS && rows >= rowsOf(runs) * LEAST_SHARE;
}

/** How many lines are below each other. */
function rowsOf(runs: Line[]): number {
  const sorted = runs.toSorted((a, b) => a.bottom - b.bottom);
  let last: Line | null = null;
  let rows = 0;
  for (const run of sorted) {
    if (last && isSameRow(last, run)) continue;
    last = run;
    rows += 1;
  }
  return rows;
}
