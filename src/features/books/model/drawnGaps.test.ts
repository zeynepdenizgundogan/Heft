import { hasGapAfter } from './drawnGaps';

const WIDTH = 500;
const sentence = { text: '1. Ich wohne in', left: 0.1, right: 0.4, bottom: 0.2, height: 0.03 };
/** A white page with black boxes, in pixels: [left, top, width, height]. */
function page(...boxes: [number, number, number, number][]) {
  const gray = new Uint8Array(WIDTH * 200).fill(240);
  for (const [left, top, width, height] of boxes) {
    for (let y = top; y < top + height; y++) gray.fill(90, y * WIDTH + left, y * WIDTH + left + width);
  }
  return { gray, width: WIDTH };
}

it('finds a line to write on', () => {
  expect(hasGapAfter(page([205, 101, 150, 1]), sentence)).toBe(true);
  // The lines of an exercise often begin below each other.
  expect(hasGapAfter(page([290, 101, 150, 1]), sentence)).toBe(true);
  const dots = Array.from({ length: 40 }, (_, at): [number, number, number, number] => [205 + at * 4, 100, 1, 1]);
  expect(hasGapAfter(page(...dots), sentence)).toBe(true);
});

it('does not find it where there is none', () => {
  expect(hasGapAfter(page(), sentence)).toBe(false);
  // A dash, the next words, and the end of the line above a picture.
  expect(hasGapAfter(page([205, 95, 15, 1]), sentence)).toBe(false);
  expect(hasGapAfter(page([205, 85, 150, 17]), sentence)).toBe(false);
  expect(hasGapAfter(page([205, 120, 150, 60]), sentence)).toBe(false);
  // Small letters in the margin, half a line lower.
  expect(hasGapAfter(page([230, 101, 150, 9]), sentence)).toBe(false);
});
