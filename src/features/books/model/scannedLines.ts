import type { Line } from './lines';

/** What we use of a line that tesseract.js read. In pixels. */
export interface ScannedLine {
  text: string;
  /** From 0 to 100. */
  confidence: number;
  bbox: { x0: number; x1: number };
  baseline: { y0: number };
  rowAttributes: { rowHeight: number };
}

interface ScannedBlock {
  paragraphs: { lines: ScannedLine[] }[];
}

/** Text has more than 80, also on a bad scan. What is read in a drawing has less. */
const SURE = 60;

/** The lines of a scanned page that is `width` pixels wide. */
export function scannedLines(blocks: ScannedBlock[] | null, width: number): Line[] {
  return (blocks ?? [])
    .flatMap(({ paragraphs }) => paragraphs.flatMap(({ lines }) => lines))
    .filter(({ text, confidence }) => confidence >= SURE && /[\p{L}\p{N}]/u.test(text))
    .map(({ text, bbox, baseline, rowAttributes }) => ({
      text: text.trim(),
      left: bbox.x0 / width,
      right: bbox.x1 / width,
      bottom: baseline.y0 / width,
      height: rowAttributes.rowHeight / width,
    }));
}
