import type { Line, Piece } from './lines';

interface Bounds {
  x0: number;
  x1: number;
}

/** What we use of a line that tesseract.js read. In pixels. */
export interface ScannedLine {
  text: string;
  /** From 0 to 100. */
  confidence: number;
  bbox: Bounds;
  baseline: { y0: number };
  rowAttributes: { rowHeight: number };
  words: { text: string; confidence: number; bbox: Bounds }[];
}

interface ScannedBlock {
  paragraphs: { lines: ScannedLine[] }[];
}

/** Text has more than 80, also on a bad scan. What is read in a drawing has less. */
const SURE = 60;

const isSure = ({ confidence }: { confidence: number }) => confidence >= SURE;

const linesIn = (blocks: ScannedBlock[] | null) =>
  (blocks ?? [])
    .flatMap(({ paragraphs }) => paragraphs.flatMap(({ lines }) => lines))
    .filter((line) => isSure(line) && /[\p{L}\p{N}]/u.test(line.text));

/** Where a line, or a word of it, is on a page that is `width` pixels wide. */
const placeOf = ({ baseline, rowAttributes }: ScannedLine, { x0, x1 }: Bounds, width: number) => ({
  left: x0 / width,
  right: x1 / width,
  bottom: baseline.y0 / width,
  height: rowAttributes.rowHeight / width,
});

/** The lines of a scanned page that is `width` pixels wide. */
export const scannedLines = (blocks: ScannedBlock[] | null, width: number): Line[] =>
  linesIn(blocks).map((line) => ({ text: line.text.trim(), ...placeOf(line, line.bbox, width) }));

/** The line of a gap to write in. It is often read as part of the word next to it. */
const GAP = /[_—]{3,}/g;

/** Each word where it is, for a page that stays as it was printed. */
export const scannedPieces = (blocks: ScannedBlock[] | null, width: number): Piece[] =>
  linesIn(blocks).flatMap((line) =>
    line.words
      .filter((word) => word.text.search(GAP) !== -1 || (isSure(word) && /[\p{L}\p{N}]/u.test(word.text)))
      .map(({ text, bbox }) => ({
        text: text.replace(GAP, (gap) => '_'.repeat(gap.length)),
        ...placeOf(line, bbox, width),
        ends: false,
      })),
  );
