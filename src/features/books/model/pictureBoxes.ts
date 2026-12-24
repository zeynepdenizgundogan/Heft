import type { Line } from './lines';

/** All numbers are widths of the page. */
export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Smaller ones are logos and signs. */
const LEAST = { width: 0.1, height: 0.06 };
/** Strips of one picture may be a little apart. */
const TOUCHING = 0.01;
const WHOLE_PAGE = 0.8;
/** With more letters than on a cover, a picture of the whole page is the paper. */
const COVER_LETTERS = 20;

const isPicture = ({ width, height }: Box) => width >= LEAST.width && height >= LEAST.height;

function around(boxes: Box[]): Box {
  const left = Math.min(...boxes.map((box) => box.left));
  const top = Math.min(...boxes.map((box) => box.top));
  const right = Math.max(...boxes.map((box) => box.left + box.width));
  const bottom = Math.max(...boxes.map((box) => box.top + box.height));
  return { left, top, width: right - left, height: bottom - top };
}

const touches = (a: Box, b: Box) =>
  a.left < b.left + b.width + TOUCHING &&
  b.left < a.left + a.width + TOUCHING &&
  a.top < b.top + b.height + TOUCHING &&
  b.top < a.top + a.height + TOUCHING;

/** Whether the text of a page is on one large picture: a drawing, or the paper from a scanner. */
export function isOnPaper(boxes: Box[], lines: Line[], pageHeight: number): boolean {
  const letters = lines.reduce((sum, { text }) => sum + (text.match(/\p{L}/gu)?.length ?? 0), 0);
  return letters >= COVER_LETTERS && boxes.some((box) => box.width * box.height > WHOLE_PAGE * pageHeight);
}

/** The pictures to show from those that a PDF has on a page of this height. */
export function pictureBoxes(boxes: Box[], pageHeight: number): Box[] {
  let found: Box[] = [];
  for (const box of boxes) {
    const left = Math.max(0, box.left);
    const top = Math.max(0, box.top);
    const width = Math.min(1, box.left + box.width) - left;
    const height = Math.min(pageHeight, box.top + box.height) - top;
    if (width <= 0 || height <= 0) continue;
    let joined: Box = { left, top, width, height };
    // The joined one may touch others that its parts did not touch.
    for (let next; (next = found.filter((other) => touches(other, joined))).length > 0; ) {
      const old = next;
      found = found.filter((other) => !old.includes(other));
      joined = around([joined, ...old]);
    }
    found.push(joined);
  }
  return found.filter(isPicture);
}

/** The brightness of every pixel, row by row. */
interface GrayPage {
  gray: Uint8Array;
  width: number;
}

/** A scanner leaves dark edges. In widths of the page. */
const MARGIN = 0.03;
/** How different from the paper a pixel of a picture is, of 255. */
const DARKER = 30;
/** How much of a row must be different. */
const BUSY = 0.04;
const BAND_GAP = 0.02;

/** Where a page that is one picture has something that is not text. */
export function darkBoxes({ gray, width }: GrayPage, lines: Line[]): Box[] {
  const height = gray.length / width;
  const paper = gray.toSorted()[gray.length >> 1]!;
  const margin = Math.round(MARGIN * width);
  const dark = gray.map((value, at) => {
    const [x, y] = [at % width, Math.floor(at / width)];
    const inside = x >= margin && x < width - margin && y >= margin && y < height - margin;
    return inside && Math.abs(value - paper) > DARKER ? 1 : 0;
  });
  for (const line of lines) {
    // Also what is a little above and below, because a page may lie askew.
    const [top, bottom] = [line.bottom - line.height * 1.6, line.bottom + line.height * 0.8].map((y) => Math.round(y * width));
    const [left, right] = [line.left - line.height, line.right + line.height].map((x) => Math.max(0, Math.round(x * width)));
    for (let y = Math.max(0, top!); y < Math.min(height, bottom!); y++) dark.fill(0, y * width + left!, y * width + Math.min(width, right!));
  }
  const count = (from: number, step: number, length: number) => {
    let sum = 0;
    for (let index = 0; index < length; index++) sum += dark[from + index * step]!;
    return sum;
  };
  const rows = Array.from({ length: height }, (_, y) => count(y * width, 1, width) >= BUSY * width);
  return bands(rows, BAND_GAP * width).flatMap(([top, bottom]) => {
    const columns = Array.from({ length: width }, (_, x) => count(top * width + x, width, bottom - top) >= BUSY * (bottom - top));
    const [left, right] = [columns.indexOf(true), columns.lastIndexOf(true) + 1];
    const box = { left: left / width, top: top / width, width: (right - left) / width, height: (bottom - top) / width };
    return left !== -1 && isPicture(box) ? [box] : [];
  });
}

/** Where `busy` is true, from start to end. A small gap does not end a band. */
function bands(busy: boolean[], gap: number): [number, number][] {
  const found: [number, number][] = [];
  for (const [index, isBusy] of busy.entries()) {
    if (!isBusy) continue;
    const last = found.at(-1);
    if (last && index - last[1] <= gap) last[1] = index + 1;
    else found.push([index, index + 1]);
  }
  return found;
}
