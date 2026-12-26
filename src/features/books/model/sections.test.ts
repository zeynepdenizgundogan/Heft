import type { BookPart } from '@/data';

import { sectionAt, sectionsOf } from './sections';

const text = (page: number, length = 100): BookPart => ({ page, kind: 'text', text: 'x'.repeat(length) });
const heading = (page: number): BookPart => ({ page, kind: 'heading', text: 'Kapitel' });
const picture = (page: number): BookPart => ({ page, kind: 'picture', picture: 0, width: 1, height: 1 });

it('starts a section at a chapter, but not between a title and its text', () => {
  const parts = [heading(0), heading(0), picture(0), text(0), text(1), heading(2), text(2)];
  expect(sectionsOf(parts)).toEqual([{ start: 0, end: 5 }, { start: 5, end: 7 }]);
});

it('divides a long chapter where a page begins', () => {
  const parts = [text(0, 5000), text(0, 5000), text(0), text(1), text(2, 7000), text(3)];
  expect(sectionsOf(parts)).toEqual([{ start: 0, end: 3 }, { start: 3, end: 5 }, { start: 5, end: 6 }]);
});

it('has every part once, also in a book without parts', () => {
  expect(sectionsOf([])).toEqual([{ start: 0, end: 0 }]);
});

it('finds the section of a part', () => {
  const sections = [{ start: 0, end: 5 }, { start: 5, end: 7 }];
  expect([0, 4, 5, 6, 99].map((part) => sectionAt(sections, part))).toEqual([0, 0, 1, 1, 1]);
});

it('has only a few printed pages in a section, because each is a large picture', () => {
  const printed = (page: number): BookPart => ({ ...picture(page), lines: [] } as BookPart);
  const sections = sectionsOf(Array.from({ length: 12 }, (_, page) => printed(page)));
  expect(sections.length).toBeGreaterThan(2);
  expect(sections[0]!.end).toBeLessThan(6);
});
