import type { Line } from './lines';

/** The brightness of a page, from its top left corner. */
export interface Gray {
  gray: Uint8Array;
  /** In pixels. */
  width: number;
}

/** From 0 to 255. A thin line is gray, because the page is made smaller. */
const DARK = 190;
/** All in heights of the letters. */
const LONG = 3;
const NEAR = 8;
const HOLE = 0.5;

/** Whether a line to write on is drawn after a sentence: "Ich wohne in ______". */
export function hasGapAfter({ gray, width }: Gray, { right, bottom, height }: Line): boolean {
  const letters = height * width;
  const line = bottom * width;
  const darkest = (x: number, from: number, to: number) => {
    let found = 255;
    for (let y = Math.round(from); y <= to; y++) found = Math.min(found, gray[y * width + x] ?? 255);
    return found;
  };
  // The line is where the letters stand, and there is nothing above and below it.
  const isDark = (x: number, from: number, to: number) => darkest(x, line + from * letters, line + to * letters) < DARK;
  const isLine = (x: number) => isDark(x, -0.15, 0.35) && !isDark(x, -0.8, -0.3) && !isDark(x, 0.45, 0.65);

  const start = Math.ceil(right * width);
  let [first, last] = [-1, -1];
  for (let x = start; x < width; x++) {
    if (isLine(x)) {
      if (first === -1) first = x;
      last = x;
      if (last - first >= LONG * letters) return true;
    } else if (first === -1 ? x - start > NEAR * letters : x - last > HOLE * letters) return false;
  }
  return false;
}
