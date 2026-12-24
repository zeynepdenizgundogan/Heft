import type { WordForms } from '@/data';

import { formatSize } from './formatSize';
import { hasText } from './hasText';
import { makeGlossary } from './makeGlossary';
import { placesOf, readPage, wordAt } from './pageText';

const line = (str: string) => ({ str, hasEOL: true });
const piece = (str: string) => ({ str, hasEOL: false });

describe('the text of a page', () => {
  it('joins lines, and words that are divided at the end of a line', () => {
    const { text } = readPage([
      line(' Der Zug fährt vom Bahn-'), line('hof ab. Vor-'), line('und Nachteile'), piece('hat die S-'), line(''),
      line('Bahn auch.'),
    ]);
    expect(text).toBe('Der Zug fährt vom Bahnhof ab. Vor- und Nachteile hat die S-Bahn auch.');
  });

  it('knows the other ways to divide a word', () => {
    for (const end of ['Bahn- ', 'Bahn\u2010', 'Bahn\u00AD']) {
      const page = readPage([line(end), line('hof ist')]);
      expect(page.text).toBe('Bahnhof ist');
      expect(page.tokens[wordAt(page, 1, 1)!]!.text).toBe('Bahnhof');
    }
  });

  it('finds the word at a place of a line, also in the middle of a divided one', () => {
    const page = readPage([line(' Er wartet am Bahn-'), line('hof.'), piece(''), line('Dann')]);
    const tapped = (item: number, offset: number) => {
      const at = wordAt(page, item, offset);
      return at === null ? null : page.tokens[at]!.text;
    };
    expect(tapped(0, 1)).toBe('Er');
    expect(tapped(0, 6)).toBe('wartet');
    expect(tapped(0, 15)).toBe('Bahnhof');
    expect(tapped(1, 2)).toBe('Bahnhof');
    expect(tapped(1, 4)).toBeNull();
    expect(tapped(3, 0)).toBe('Dann');
    // The end of a word belongs to it too: fingers are not exact.
    expect(tapped(0, 10)).toBe('wartet');
  });

  it('knows where a word is on the page', () => {
    const page = readPage([line(' Er wartet am Bahn-'), line('hof.')]);
    const at = wordAt(page, 1, 0)!;
    expect(placesOf(page, at)).toEqual([{ item: 0, start: 14, end: 18 }, { item: 1, start: 0, end: 3 }]);
    expect(placesOf(page, wordAt(page, 0, 1)!)).toEqual([{ item: 0, start: 1, end: 3 }]);
  });

  it('knows the sentences, and may be empty', () => {
    const page = readPage([line('Eins ist da. Zwei auch.')]);
    expect(page.tokens.find(({ text }) => text === 'Zwei')?.sentence).toBe(1);
    expect(readPage([line(' '), piece('')]).tokens).toEqual([]);
  });
});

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
  expect(hasText(['', page, '', page])).toBe(true);
  expect(hasText(['', '12', '', '\uE001\uE002'.repeat(99)])).toBe(false);
  expect(hasText([])).toBe(false);
});

it('writes sizes for people', () => {
  expect([0, 400_000, 12_340_000, 1_234_000_000, 4_500_000_000].map(formatSize)).toEqual([
    '0 MB', '0.4 MB', '12 MB', '1.2 GB', '4.5 GB',
  ]);
});
