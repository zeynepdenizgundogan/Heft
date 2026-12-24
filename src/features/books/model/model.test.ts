import type { WordForms } from '@/data';

import { formatSize } from './formatSize';
import { hasText, ownTexts } from './hasText';
import { makeGlossary } from './makeGlossary';

describe('the glossary of a book', () => {
  const forms: WordForms = {
    words: [['morgen', 'tomorrow'], ['der Morgen', 'morning'], ['gehen', 'to go']],
    forms: { morgen: [0, 1], ging: 2 },
  };

  it('has the base form and meaning of each word, and knows nouns by their capital', () => {
    expect(makeGlossary(['Morgen ging er. Am Morgen, morgen xyz.'], forms)).toEqual({
      Morgen: { word: 'der Morgen', meaning: 'morning' },
      morgen: { word: 'morgen', meaning: 'tomorrow' },
      ging: { word: 'gehen', meaning: 'to go' },
    });
    // At the start of a sentence a capital says nothing.
    expect(makeGlossary(['Morgen kommt er.'], forms).Morgen?.word).toBe('morgen');
  });
});

it('tells a book with text from pictures of pages', () => {
  const page = 'Es war einmal ein Mann, der jeden Morgen mit dem Zug in die Stadt fuhr.';
  expect(hasText([page, page], 4)).toBe(true);
  expect(hasText(['12', '\uE001\uE002'.repeat(99)], 4)).toBe(false);
  expect(hasText([], 0)).toBe(false);
});

it('writes sizes for people', () => {
  expect([0, 400_000, 12_340_000, 1_234_000_000, 4_500_000_000].map(formatSize)).toEqual([
    '0 MB', '0.4 MB', '12 MB', '1.2 GB', '4.5 GB',
  ]);
});

it('does not count what a library prints on every page as text of the book', () => {
  const stamp = (page: number) => `Digitalisiert durch die Bibliothek ${page}`;
  expect(ownTexts([stamp(1), stamp(2), stamp(3), 'Der Zug'])).toEqual(['', '', '', 'Der Zug']);
  expect(ownTexts(['Ja.', 'Ja.'])).toEqual(['Ja.', 'Ja.']);
});
