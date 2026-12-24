import type { Line, Piece } from './lines';
import { isPrinted, runsOf } from './printedPage';

const HEIGHT = 0.02;
const run = (text: string, left: number, bottom: number): Line => ({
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

  it('leave out what is written upwards, next to a photo', () => {
    expect(runsOf([piece('Foto: Privat', 0.1, 0.2, { turned: true }), piece('Er', 0.1, 0.2)]).map(({ text }) => text)).toEqual(['Er']);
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
    expect(isPrinted([...story.slice(0, 5), run('1. Ich ______ nach Hause.', 0.1, 0.5), run('2. Er ........ ein Buch.', 0.1, 0.6), run('3. Du ___ alt.', 0.1, 0.7)])).toBe(true);
  });
  it('when the gaps are only empty room', () => {
    expect(isPrinted([0.1, 0.2, 0.3, 0.4].flatMap((y, at) => [run('Ich habe', 0.1, y), run('ein Buch gelesen', 0.3 + at * 0.03, y)]))).toBe(true);
  });
});

it('stays as it was printed when a line is drawn after its sentences', () => {
  const exercise = ['1. Ich komme aus', '2. Ich wohne in', '3. Ich lerne'].map((text, row) => run(text, 0.1, 0.1 + row * 0.05));
  expect(isPrinted(exercise)).toBe(false);
  expect(isPrinted(exercise, () => true)).toBe(true);
  // The dots of a table of contents lead to a number.
  const contents = exercise.flatMap((line) => [line, run('12', 0.8, line.bottom)]);
  expect(isPrinted(contents, () => true)).toBe(false);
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
  it('when many words are explained in the margin or below', () => {
    const notes = Array.from({ length: 15 }, (_, at) => run('der Wald: forest', 0.75, 0.1 + at * 0.06));
    expect(isPrinted([...story, ...notes])).toBe(false);
    const inFront = story.map((line) => ({ ...line, left: line.left + 0.25, right: line.right + 0.25 }));
    expect(isPrinted([...inFront, ...notes.map((note) => ({ ...note, left: 0.1, right: 0.26 }))])).toBe(false);
    const below = rows(5, ['der Wald', 0.1], ['the forest', 0.5]).map((line) => ({ ...line, bottom: line.bottom + 0.7 }));
    expect(isPrinted([...story.slice(0, 20), ...below])).toBe(false);
  });
  it('when somebody stops talking twice', () => {
    expect(isPrinted([...story, run('Ich weiß nicht .....', 0.1, 1.1), run('Vielleicht .....', 0.1, 1.2)])).toBe(false);
  });
  it('when a few words are explained in the margin', () => {
    const notes = [0.16, 0.31, 0.46, 0.61, 0.76].map((bottom) => run('der Wald: forest', 0.75, bottom));
    expect(isPrinted([...story, ...notes])).toBe(false);
  });
});
