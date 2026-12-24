import { layOut, pageAt, pagesNear } from './layout';

describe('where the pages of a book are', () => {
  // Two tall pages and a wide one. All are as wide as the column.
  const layout = layOut([{ width: 100, height: 150 }, { width: 200, height: 300 }, { width: 300, height: 150 }], 0.1);

  it('puts them below each other, in widths of the column', () => {
    expect(layout.pages.map(({ top }) => top)).toEqual([0, 1.6, 3.2]);
    expect(layout.pages.map(({ height }) => height)).toEqual([1.5, 1.5, 0.5]);
    expect(layout.height).toBeCloseTo(3.7);
  });

  it('knows which pages are near, so that only they are drawn', () => {
    expect(pagesNear(layout, 0, 1)).toEqual([0, 0]);
    expect(pagesNear(layout, 1.2, 1)).toEqual([0, 1]);
    expect(pagesNear(layout, 2, 1.3)).toEqual([1, 2]);
  });

  it('knows which page is being read', () => {
    expect(pageAt(layout, 0, 1)).toBe(0);
    expect(pageAt(layout, 1.3, 1)).toBe(0);
    expect(pageAt(layout, 1.45, 1)).toBe(1);
    // At the end, the last page can't reach the top.
    expect(pageAt(layout, 2.7, 1)).toBe(2);
  });
});
