import type { Mark, TextRange } from '@/data';

import { colorOf, marksByPart, snapToWords, textIn, withMark } from './marks';

const PARTS = ['Der „Zug“ war voll.', 'Er wartet auf den Bus, oder?', '…'];
const range = (part: number, offset: number, endPart: number, end: number): TextRange => ({
  start: { part, offset },
  end: { part: endPart, offset: end },
});
const mark = (place: TextRange, color: Mark['color'] = 'yellow'): Mark => ({ textId: 't', color, ...place });

describe('what the user marked', () => {
  it('becomes whole words, with the punctuation inside and at the end', () => {
    expect(snapToWords(range(0, 6, 0, 11), PARTS)).toEqual(range(0, 5, 0, 13));
    expect(textIn(range(0, 5, 0, 13), PARTS)).toBe('Zug“ war');
    expect(snapToWords(range(1, 10, 1, 28), PARTS)).toEqual(range(1, 10, 1, 28));
  });

  it('has no spaces around it', () => {
    expect(snapToWords(range(0, 9, 0, 14), PARTS)).toEqual(range(0, 10, 0, 13));
  });

  it('may go over several sentences', () => {
    const place = snapToWords(range(0, 15, 1, 5), PARTS)!;
    expect(place).toEqual(range(0, 14, 1, 9));
    expect(textIn(place, PARTS)).toBe('voll. Er wartet');
  });

  it('may go over a picture, which has no words', () => {
    expect(textIn(range(0, 14, 2, 2), ['Der „Zug“ war voll.', '', 'Er wartet.'])).toBe('voll. Er');
  });

  it('does not count parts where only the edge was touched', () => {
    expect(snapToWords(range(0, 19, 1, 2), PARTS)).toEqual(range(1, 0, 1, 2));
    expect(snapToWords(range(0, 14, 1, 0), PARTS)).toEqual(range(0, 14, 0, 19));
  });

  it('is nothing without a word', () => {
    expect(snapToWords(range(0, 9, 0, 10), PARTS)).toBeNull();
    expect(snapToWords(range(2, 0, 2, 1), PARTS)).toBeNull();
  });
});

describe('the colors of a text', () => {
  const sentence = mark(range(0, 14, 2, 1));
  const word = mark(range(1, 3, 1, 9), 'blue');

  it('are known for each part', () => {
    const parts = marksByPart([sentence, word]);
    expect([...parts.keys()]).toEqual([0, 1, 2]);
    expect(colorOf(parts.get(0), 10, 13)).toBeUndefined();
    expect(colorOf(parts.get(0), 14, 18)).toBe('yellow');
    expect(colorOf(parts.get(2), 0, 1)).toBe('yellow');
    expect(colorOf(undefined, 0, 1)).toBeUndefined();
  });

  it('show a word inside a sentence in its own color', () => {
    const parts = marksByPart([word, sentence]);
    expect(colorOf(parts.get(1), 3, 9)).toBe('blue');
    expect(colorOf(parts.get(1), 10, 13)).toBe('yellow');
  });
});

it('gives a place one color, changes it and takes it away', () => {
  const [here, there] = [range(1, 3, 1, 9), range(0, 5, 0, 8)];
  const both = withMark([mark(there)], { textId: 't', ...here }, 'red');
  expect(both).toEqual([mark(there), mark(here, 'red')]);
  expect(withMark(both, { textId: 't', ...here }, 'green')).toEqual([mark(there), mark(here, 'green')]);
  expect(withMark([mark(here)], { textId: 't', ...here }, null)).toBeUndefined();
  expect(withMark(undefined, { textId: 't', ...here }, null)).toBeUndefined();
  // The order stays, so changing nothing is noticed as nothing.
  const two = [mark(here, 'blue'), mark(there, 'red')];
  expect(withMark(two, { textId: 't', ...here }, 'blue')).toEqual(two);
  // The same place in another text is another place.
  expect(withMark([mark(here)], { textId: 'u', ...here }, null)).toEqual([mark(here)]);
});
