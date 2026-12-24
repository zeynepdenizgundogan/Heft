import { darkBoxes, isOnPaper, pictureBoxes, type Box } from './pictureBoxes';

const box = (left: number, top: number, width: number, height: number): Box => ({ left, top, width, height });
const line = (bottom: number) => ({ text: 'Es war einmal ein Mann.', left: 0.1, right: 0.9, bottom, height: 0.02 });

describe('the pictures of a page', () => {
  it('joins the strips of one picture, and leaves out logos', () => {
    const strips = [box(0.1, 0.1, 0.5, 0.1), box(0.1, 0.2, 0.5, 0.1), box(0.9, 1.3, 0.03, 0.03)];
    const [only, ...others] = pictureBoxes(strips, 1.4);
    expect(others).toEqual([]);
    expect(only!.height).toBeCloseTo(0.2);
  });

  it('knows the paper behind the text from a cover', () => {
    const paper = [box(0, 0, 1, 1.4)];
    expect(isOnPaper(paper, [line(0.2), line(0.23), line(0.26)], 1.4)).toBe(true);
    expect(isOnPaper(paper, [{ ...line(0.2), text: 'Der Zug' }], 1.4)).toBe(false);
    expect(isOnPaper([box(0, 0, 1, 0.5)], [line(0.8)], 1.4)).toBe(false);
    expect(pictureBoxes(paper, 1.4)).toHaveLength(1);
  });

  it('has nothing outside of the page', () => {
    expect(pictureBoxes([box(-0.1, 1.2, 0.6, 0.5)], 1.4)).toEqual([box(0, 1.2, 0.5, expect.closeTo(0.2))]);
  });
});

describe('the pictures of a page from a scanner', () => {
  const [WIDTH, HEIGHT] = [100, 140];
  /** Paper with dark places, all in pixels. */
  const scan = (...dark: [left: number, top: number, width: number, height: number][]) => {
    const gray = new Uint8Array(WIDTH * HEIGHT).fill(230);
    for (const [left, top, width, height] of dark)
      for (let y = top; y < top + height; y++) gray.fill(90, y * WIDTH + left, y * WIDTH + left + width);
    return { gray, width: WIDTH };
  };

  it('finds what is dark and has no text', () => {
    const [only, ...others] = darkBoxes(scan([20, 60, 50, 30], [10, 18, 80, 2]), [line(0.2)]);
    expect(others).toEqual([]);
    expect(only).toEqual(box(0.2, 0.6, 0.5, 0.3));
  });

  it('finds two pictures with text between them', () => {
    const found = darkBoxes(scan([20, 20, 50, 30], [10, 58, 80, 2], [20, 70, 50, 30]), [line(0.6)]);
    expect(found.map(({ top }) => top)).toEqual([0.2, 0.7]);
  });

  it('does not take dirt, a line or the dark edge of a scan for a picture', () => {
    expect(darkBoxes(scan([0, 0, 2, 140], [40, 40, 2, 2], [10, 70, 80, 1]), [])).toEqual([]);
  });

  it('finds nothing on an empty page', () => {
    expect(darkBoxes(scan(), [])).toEqual([]);
  });
});
