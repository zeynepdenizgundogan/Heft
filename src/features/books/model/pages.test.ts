import type { BookPart } from '@/data';

import { pageOf, startOf } from './pages';

const text = (page: number): BookPart => ({ page, kind: 'text', text: 'x' });

describe('pages and places', () => {
  const parts: BookPart[] = [
    text(0), { page: 1, kind: 'text', text: '', turns: [{ page: 2, word: 5 }, { page: 4, word: 9 }] }, text(4), text(5),
  ];

  it('knows the page of a place, also inside of a paragraph', () => {
    const places = [[0, 3], [1, 4], [1, 5], [1, 8], [1, 99], [2, 0]];
    expect(places.map(([part, word]) => pageOf(parts, { part: part!, word: word! }))).toEqual([0, 1, 2, 2, 4, 4]);
  });

  it('finds where to open a page, also one on which there is nothing', () => {
    expect([0, 1, 2, 3, 4, 5, 9].map((page) => startOf(parts, page))).toEqual([
      { part: 0, word: 0 }, { part: 1, word: 0 }, { part: 1, word: 5 }, { part: 1, word: 5 }, { part: 1, word: 9 },
      { part: 3, word: 0 }, { part: 3, word: 0 },
    ]);
    expect(startOf([], 4)).toEqual({ part: 0, word: 0 });
  });
});
