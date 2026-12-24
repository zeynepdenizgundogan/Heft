import type { Line } from './lines';
import { makeParts, type ReadPage } from './makeParts';

/** Lines below each other. `>` begins further right, and an empty text is a larger gap. */
function page(texts: string[], pictures: ReadPage['pictures'] = []): ReadPage {
  let bottom = 0.1;
  const lines = texts.flatMap((text): Line[] => {
    bottom += text === '' ? 0.02 : 0.03;
    if (text === '') return [];
    const [, large, indent, words] = /^(#?)(>?)(.*)$/.exec(text)!;
    const left = indent ? 0.14 : 0.1;
    const height = large ? 0.04 : 0.02;
    return [{ text: words!, left, right: left + words!.length * height * 0.5, bottom, height }];
  });
  return { lines, pictures };
}
/** 40 letters are a full line. */
const FULL = 'Er geht heute sehr früh mit ihr in den Ho';
const STOP = 'Er geht heute sehr früh mit ihr ins Haus.';
const texts = (...pages: ReadPage[]) => makeParts(pages).map((part) => (part.kind === 'picture' ? part.picture : part.text));

it('joins the lines of a paragraph', () => {
  expect(texts(page([FULL, 'f. Dort wartet der Mann, und er', 'liest.']))).toEqual([
    `${FULL} f. Dort wartet der Mann, und er liest.`,
  ]);
});

it('starts a paragraph after a gap, and where a line begins further right', () => {
  expect(texts(page([FULL, FULL, '', STOP, `>${FULL}`, FULL]))).toEqual([
    `${FULL} ${FULL}`, STOP, `${FULL} ${FULL}`,
  ]);
  // Here the text goes around a picture.
  expect(texts(page([STOP, FULL, `>${FULL}`, `>${FULL}`]))).toEqual([`${STOP} ${FULL} ${FULL} ${FULL}`]);
});

it('starts a paragraph where the next word had room in the line above', () => {
  expect(texts(page([FULL, '„Kommst du mit?“', '„Nein.“', FULL]))).toEqual([
    `${FULL} „Kommst du mit?“`, '„Nein.“', FULL,
  ]);
  // Next to a picture the lines are short too. Only the end of a sentence says something.
  expect(texts(page([FULL, 'Er geht mit', 'ihr in den Hof']))).toEqual([`${FULL} Er geht mit ihr in den Hof`]);
});

it('knows titles by their size, and joins their lines', () => {
  const parts = makeParts([page(['#Der Zug', '#kommt nicht', FULL, 'Ja.'])]);
  expect(parts).toEqual([
    { page: 0, kind: 'heading', text: 'Der Zug kommt nicht' },
    { page: 0, kind: 'text', text: `${FULL} Ja.` },
  ]);
});

it('goes on with a paragraph on the next page, also with a divided word', () => {
  const parts = makeParts([page([FULL, 'Er geht heute sehr früh wieder zum Bahn-']), page(['hof. Dort wartet er.', '', FULL])]);
  expect(parts).toEqual([
    {
      page: 0,
      kind: 'text',
      text: `${FULL} Er geht heute sehr früh wieder zum Bahnhof. Dort wartet er.`,
      // "Dort" is the first whole word on the next page.
      turns: [{ page: 1, word: 18 }],
    },
    { page: 1, kind: 'text', text: FULL },
  ]);
  expect(texts(page([FULL, FULL]), page(['Mann kommt.']))).toEqual([`${FULL} ${FULL} Mann kommt.`]);
});

it('ends a paragraph that never ends, at the end of a sentence', () => {
  const lines = Array.from({ length: 200 }, (_, index) => (index % 4 === 3 ? STOP : FULL));
  const parts = makeParts([page(lines)]);
  expect(parts.length).toBeGreaterThan(1);
  for (const part of parts) expect(part.kind === 'text' && part.text.endsWith('.') && part.text.length < 3500).toBe(true);
});

it('does not go on after the end of a sentence, a short line, or before a title', () => {
  expect(texts(page([FULL, 'Ende.']), page(['Dann kam er.']))).toEqual([`${FULL} Ende.`, 'Dann kam er.']);
  expect(texts(page(['Leichte Lektüre']), page([FULL, 'Ja.']))).toEqual(['Leichte Lektüre', `${FULL} Ja.`]);
  expect(texts(page([FULL]), page(['#und dann', FULL]))).toEqual([FULL, 'und dann', FULL]);
});

it('puts pictures between the lines around them, and goes on with the text after a picture', () => {
  const picture = (number: number, top: number) => ({ picture: number, top, height: 0.1, size: { width: 80, height: 60 } });
  const parts = makeParts([
    page([FULL, 'Ja.', '', '', '', '', '', '', 'Nein.'], [picture(0, 0.18)]),
    page([FULL, 'und er'], []),
    page(['', '', '', '', '', '', 'geht.'], [picture(1, 0)]),
  ]);
  expect(parts.map((part) => (part.kind === 'picture' ? part : part.text))).toEqual([
    `${FULL} Ja.`,
    { page: 0, kind: 'picture', picture: 0, width: 80, height: 60 },
    'Nein.',
    `${FULL} und er geht.`,
    { page: 2, kind: 'picture', picture: 1, width: 80, height: 60 },
  ]);
});

it('has nothing to say about empty pages', () => {
  expect(makeParts([page([]), page([])])).toEqual([]);
});

describe('a page that stays as it was printed', () => {
  const run = { text: 'Ich ___ müde.', left: 0.1, right: 0.4, bottom: 0.2, height: 0.02 };
  const printed = { ...page(['Ich ___ müde.']), printed: { picture: 7, size: { width: 1400, height: 1980 }, runs: [run] } };

  it('is one picture with its lines, and the text around it does not go on through it', () => {
    const [before, middle, after] = makeParts([page([FULL]), printed, page([`f${FULL}`])]);
    expect(before).toEqual({ page: 0, kind: 'text', text: FULL });
    expect(middle).toEqual({ page: 1, kind: 'picture', picture: 7, width: 1400, height: 1980, lines: [run] });
    expect(after).toEqual({ page: 2, kind: 'text', text: `f${FULL}` });
  });

  it('does not say how large the letters of a story are', () => {
    const large = Array.from({ length: 5 }, () => ({ ...printed, lines: printed.lines.map((line) => ({ ...line, text: FULL, height: 0.01 })) }));
    expect(makeParts([...large, page([FULL, 'Ja.'])]).at(-1)).toMatchObject({ kind: 'text' });
  });
});
