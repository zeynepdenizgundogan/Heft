import type { Piece } from './lines';
import { inLines, isPrinted, runsOf, type Run } from './printedPage';

const HEIGHT = 0.02;
const run = (text: string, left: number, bottom: number): Run => ({
  text, left, bottom, right: left + text.length * 0.01, height: HEIGHT,
});
const piece = (text: string, left: number, bottom: number, more: Partial<Piece> = {}): Piece => ({
  ...run(text, left, bottom), ends: false, ...more,
});
/** Runs at these places in each of the rows below each other. */
const rows = (count: number, ...cells: [string, number][]) =>
  Array.from({ length: count }, (_, row) => cells.map(([text, left]) => run(text, left, 0.1 + row * 0.03))).flat();
const story = rows(30, ['Er ging mit ihr durch den dunklen Wald nach Hause.', 0.1]);

describe('the runs of a page', () => {
  it('are pieces that stand next to each other, with the spaces between them', () => {
    const runs = runsOf([
      piece('Er ', 0.1, 0.2), piece('fährt', 0.13, 0.2), piece('nach', 0.19, 0.2), piece('Köln', 0.4, 0.2),
      piece('Sie', 0.1, 0.23),
    ]);
    expect(runs.map(({ text }) => text)).toEqual(['Er fährt nach', 'Köln', 'Sie']);
    expect(runs[0]).toMatchObject({ left: 0.1, right: 0.23, bottom: 0.2 });
  });

  it('do not divide a word that is partly bold', () => {
    expect(runsOf([piece('Ver', 0.1, 0.2), piece('ben', 0.13, 0.2)]).map(({ text }) => text)).toEqual(['Verben']);
  });

  it('do not join a column to one further left', () => {
    expect(runsOf([piece('rechts', 0.5, 0.2), piece('links', 0.1, 0.2)])).toHaveLength(2);
  });

  it('have no empty ones', () => expect(runsOf([piece(' ', 0.1, 0.2), piece('', 0.3, 0.2)])).toEqual([]));
});

describe('a page stays as it was printed', () => {
  it('when it has two columns, also when they are near to each other', () => {
    const [left, right]: [[string, number], [string, number]] = [['Er ging mit ihr durch den Wald, aber', 0.1], ['dann kam der Wolf und sagte: Halt!', 0.485]];
    expect(isPrinted(rows(20, left, right))).toBe(true);
  });
  it('when it is a little askew, so that its columns are not level', () => {
    const left = rows(10, ['Er ging mit ihr durch den Wald, aber', 0.1]);
    const right = rows(10, ['dann kam der Wolf und sagte: Halt!', 0.5]).map((line) => ({ ...line, bottom: line.bottom - 0.016 }));
    expect(isPrinted([...left, ...right])).toBe(true);
  });
  it('when it has a table', () => expect(isPrinted([...story.slice(0, 8), ...rows(4, ['ich', 0.1], ['gehe', 0.3], ['ging', 0.5])])).toBe(true));
  it('when it has gaps to write in', () => {
    expect(isPrinted([...story.slice(0, 5), run('1. Ich ______ nach Hause.', 0.1, 0.5), run('2. Er ........ ein Buch.', 0.1, 0.6)])).toBe(true);
  });
  it('when the gaps are only empty room', () => {
    expect(isPrinted([0.1, 0.2, 0.3, 0.4].flatMap((y, at) => [run('Ich habe', 0.1, y), run('ein Buch gelesen', 0.3 + at * 0.03, y)]))).toBe(true);
  });
});

describe('a page becomes text', () => {
  it('when it is a story', () => expect(isPrinted(story)).toBe(false));
  it('when it is empty', () => expect(isPrinted([])).toBe(false));
  it('when only its running title is wide apart', () => {
    expect(isPrinted([run('Der Zug', 0.1, 0.05), run('Kapitel Eins', 0.7, 0.05), ...story])).toBe(false);
  });
  it('when it is a table of contents', () => {
    expect(isPrinted(rows(12, ['Der Bahnhof ............... 12', 0.1]))).toBe(false);
    expect(isPrinted(rows(12, ['Der Bahnhof .........', 0.1], ['12', 0.8]))).toBe(false);
  });
  it('when its paragraphs have numbers in front', () => {
    expect(isPrinted(rows(12, ['1.', 0.1], ['Der Mann geht nach Hause.', 0.2]))).toBe(false);
  });
  it('when a few words are explained in the margin', () => {
    const notes = [0.16, 0.31, 0.46, 0.61, 0.76].map((bottom) => run('der Wald: forest', 0.75, bottom));
    expect(isPrinted([...story, ...notes])).toBe(false);
  });
});

it('gives each line its tokens, also when a sentence goes on', () => {
  const token = (text: string, isWord = true) => ({ text, isWord, sentence: 0 });
  const lines = inLines([token('Er'), token(' ', false), token('geht'), token('.\n', false), token('Sie'), token('\n', false), token('kommt')]);
  expect(lines).toEqual([
    [{ text: 'Er', token: 0 }, { text: ' ', token: 1 }, { text: 'geht', token: 2 }, { text: '.', token: 3 }],
    [{ text: 'Sie', token: 4 }],
    [{ text: 'kommt', token: 6 }],
  ]);
});
