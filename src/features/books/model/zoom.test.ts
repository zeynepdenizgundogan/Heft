import { limitZoom, scrollAfterZoom, stepZoom, wheelZoom } from './zoom';

it('goes from step to step, also after a pinch', () => {
  expect([stepZoom(1, 1), stepZoom(1.3, 1), stepZoom(1.3, -1)]).toEqual([1.25, 1.5, 1.25]);
  expect([stepZoom(1, -1), stepZoom(3, 1)]).toEqual([null, null]);
  expect([limitZoom(0.4), limitZoom(9)]).toEqual([1, 3]);
});

it('zooms a little for each notch of a mouse wheel', () => {
  expect(wheelZoom(1, -120)).toBeGreaterThan(1.1);
  expect(wheelZoom(1, -120)).toBeLessThan(1.5);
  expect(wheelZoom(2, -3)).toBeCloseTo(2.06, 1);
});

describe('what is under the fingers stays there', () => {
  it('in a page as wide as the screen', () => {
    const scroll = { left: 0, top: 1000 };
    expect(scrollAfterZoom({ scroll, around: { x: 100, y: 200 }, screen: 400, before: 400, after: 800 })).toEqual({
      left: 100, top: 2200,
    });
  });

  it('in a page with free room beside it', () => {
    // The page starts at 200, so 300 is 100 inside it, and 200 when it is twice as large.
    const after = scrollAfterZoom({ scroll: { left: 0, top: 0 }, around: { x: 300, y: 0 }, screen: 800, before: 400, after: 800 });
    expect(after.left).toBe(-100);
  });
});
