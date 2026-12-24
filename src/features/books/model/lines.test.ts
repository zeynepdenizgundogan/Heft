import { linesOf, type Piece } from './lines';

const piece = (text: string, left: number, bottom: number, more: Partial<Piece> = {}): Piece => ({
  text, left, bottom, right: left + text.length * 0.01, height: 0.02, ends: false, ...more,
});

it('makes lines of the pieces of a page', () => {
  const lines = linesOf([
    piece('Der ', 0.1, 0.2), piece('Zug', 0.14, 0.2), piece(' ', 0.17, 0.2, { ends: true }),
    piece('kommt.', 0.1, 0.23, { ends: true }),
  ]);
  expect(lines).toEqual([
    { text: 'Der Zug', left: 0.1, right: 0.17, bottom: 0.2, height: 0.02 },
    { text: 'kommt.', left: 0.1, right: 0.16, bottom: 0.23, height: 0.02 },
  ]);
});

it('keeps a small raised number in its line, and has no empty lines', () => {
  const lines = linesOf([
    piece('der Hof', 0.1, 0.2), piece('3', 0.17, 0.193, { height: 0.01 }), piece(' liegt', 0.18, 0.2, { ends: true }),
    piece(' ', 0.1, 0.25, { ends: true }),
    piece('unten', 0.1, 0.4),
  ]);
  expect(lines.map(({ text, height }) => [text, height])).toEqual([['der Hof3 liegt', 0.02], ['unten', 0.02]]);
});
