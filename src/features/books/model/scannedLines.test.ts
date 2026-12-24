import { scannedLines, type ScannedLine } from './scannedLines';

const line = (text: string, more: Partial<ScannedLine> = {}): ScannedLine => ({
  text, confidence: 95, bbox: { x0: 100, x1: 900 }, baseline: { y0: 300 }, rowAttributes: { rowHeight: 20 }, ...more,
});

it('has the lines of a page in parts of its width', () => {
  const blocks = [{ paragraphs: [{ lines: [line('Der Zug \n')] }, { lines: [line('kommt.')] }] }];
  expect(scannedLines(blocks, 1000)).toEqual([
    { text: 'Der Zug', left: 0.1, right: 0.9, bottom: 0.3, height: 0.02 },
    { text: 'kommt.', left: 0.1, right: 0.9, bottom: 0.3, height: 0.02 },
  ]);
});

it('leaves out what was read in a picture', () => {
  const blocks = [{ paragraphs: [{ lines: [line('~ | ='), line('Wz ,', { confidence: 31 }), line('7')] }] }];
  expect(scannedLines(blocks, 1000).map(({ text }) => text)).toEqual(['7']);
  expect(scannedLines(null, 1000)).toEqual([]);
});
