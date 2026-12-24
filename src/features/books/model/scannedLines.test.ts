import { scannedLines, scannedPieces, type ScannedLine } from './scannedLines';

const line = (text: string, more: Partial<ScannedLine> = {}): ScannedLine => ({
  text, confidence: 95, bbox: { x0: 100, x1: 900 }, baseline: { y0: 300 }, rowAttributes: { rowHeight: 20 }, words: [], ...more,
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

it('has the words where they are, but none that is not sure', () => {
  const word = (text: string, x0: number, x1: number, confidence = 90) => ({ text, confidence, bbox: { x0, x1 } });
  const words = [word('Ich', 100, 130), word('|', 200, 210), word('zxq', 220, 260, 20), word('gehe.', 700, 760)];
  const blocks = [{ paragraphs: [{ lines: [line('Ich gehe.', { words }), line('~', { words: [word('ab', 1, 2)] })] }] }];
  expect(scannedPieces(blocks, 1000)).toEqual([
    { text: 'Ich', left: 0.1, right: 0.13, bottom: 0.3, height: 0.02, ends: false },
    { text: 'gehe.', left: 0.7, right: 0.76, bottom: 0.3, height: 0.02, ends: false },
  ]);
});

it('keeps a word that touches the line of a gap, although nobody can be sure of it', () => {
  const words = [
    { text: '1.Ich——__', confidence: 0, bbox: { x0: 100, x1: 400 } },
    { text: 'müde.', confidence: 95, bbox: { x0: 420, x1: 500 } },
  ];
  const blocks = [{ paragraphs: [{ lines: [line('1.Ich——__ müde.', { words })] }] }];
  expect(scannedPieces(blocks, 1000).map(({ text }) => text)).toEqual(['1.Ich____', 'müde.']);
});
