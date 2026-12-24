import type { Line } from './lines';
import { inLines, printedText, printedTokens } from './printedText';

const line = (text: string, left: number, bottom: number): Line => ({ text, left, bottom, right: left + text.length * 0.01, height: 0.02 });
/** Lines below each other. */
const column = (left: number, ...texts: string[]) => texts.map((text, row) => line(text, left, 0.1 + row * 0.03));
const sentences = (lines: Line[]) => {
  const all: string[] = [];
  for (const { text, sentence } of printedTokens(lines)) all[sentence] = (all[sentence] ?? '') + text;
  return all.map((text) => text.trim());
};

it('makes a divided word whole, but not "Vor- und Nachteile"', () => {
  expect(printedText(column(0.1, 'Er wartet am Bahn-', 'hof und isst Obst-', 'und Käsekuchen.'))).toBe(
    'Er wartet am Bahnhof und isst Obst-\nund Käsekuchen.',
  );
});

it('has the same letters in its tokens', () => {
  const lines = [...column(0.1, 'Er wartet am Bahn-', 'hof. Der Zug kommt.'), line('ich gehe', 0.6, 0.1)];
  expect(printedTokens(lines).map(({ text }) => text).join('')).toBe(printedText(lines));
});

it('lets a sentence go on in the next line, but not in another place of a table', () => {
  expect(sentences(column(0.1, 'Er ging mit ihr durch den dunklen', 'Wald nach Hause. Dann kam er.'))).toEqual([
    'Er ging mit ihr durch den dunklen\nWald nach Hause.', 'Dann kam er.',
  ]);
  expect(sentences([line('ich gehe', 0.1, 0.1), line('du kommst', 0.5, 0.1), line('ich mache', 0.1, 0.13), line('auf', 0.5, 0.13)])).toEqual([
    'ich gehe', 'du kommst', 'ich mache', 'auf',
  ]);
  expect(sentences(column(0.1, '1. Ich komme sehr gern mit euch', '2. Er geht nach Hause'))).toEqual([
    '1. Ich komme sehr gern mit euch', '2. Er geht nach Hause',
  ]);
});

it('gives each line its pieces, also of a divided word', () => {
  const lines = column(0.1, 'am Bahn-', 'hof.');
  expect(inLines(printedTokens(lines), lines)).toEqual([
    [{ text: 'am', token: 0, start: 0 }, { text: ' ', token: 1, start: 2 }, { text: 'Bahn', token: 2, start: 3 }],
    [{ text: 'hof', token: 2, start: 7 }, { text: '.', token: 3, start: 10 }],
  ]);
});
