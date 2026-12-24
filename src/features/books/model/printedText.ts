/** The text of a page that stays as it was printed. */
import { parseText, type Paragraph } from '@/features/reader';

import { isDivided, withoutHyphen } from './joinLines';
import type { Line } from './lines';

/** In heights of the letters. What is shorter is in a table, and does not go on below. */
const SHORT = 10;
const NEXT_LINE = 2.5;
/** In widths of the page. */
const SAME_LEFT = 0.05;

/** What each line gives to the text. A divided word is whole there, as in "Bahn-" and "hof". */
const piecesOf = (lines: Line[]): string[] =>
  lines.map(({ text }, index) => {
    const next = lines[index + 1];
    if (!next) return text;
    return isDivided(text, next.text) ? withoutHyphen(text) : `${text}\n`;
  });

export const printedText = (lines: Line[]): string => piecesOf(lines).join('');

/** Whether a sentence may go on in the next line. */
function goesOn(line: Line, next: Line | undefined): boolean {
  if (!next) return false;
  if (isDivided(line.text, next.text)) return true;
  const down = (next.bottom - line.bottom) / line.height;
  const isBelow = down > 0 && down < NEXT_LINE && Math.abs(next.left - line.left) < SAME_LEFT;
  return isBelow && line.right - line.left > SHORT * line.height && /^[\p{L}„"»(]/u.test(next.text);
}

/** The same text in words. The cells of a table and the parts of an exercise are sentences of their own. */
export function printedTokens(lines: Line[]): Paragraph {
  const tokens: Paragraph = [];
  let block = '';
  for (const [index, piece] of piecesOf(lines).entries()) {
    block += piece;
    if (goesOn(lines[index]!, lines[index + 1])) continue;
    const before = (tokens.at(-1)?.sentence ?? -1) + 1;
    tokens.push(...(parseText(block)[0] ?? []).map((token) => ({ ...token, sentence: token.sentence + before })));
    if (block.endsWith('\n')) tokens.push({ text: '\n', isWord: false, sentence: tokens.at(-1)?.sentence ?? 0 });
    block = '';
  }
  return tokens;
}

/** A token, or what one line has of it. `start` is its place in the text. */
interface PrintedPiece {
  text: string;
  token: number;
  start: number;
}

/** Which tokens are in which line. */
export function inLines(tokens: Paragraph, lines: Line[]): PrintedPiece[][] {
  let from = 0;
  const ends = piecesOf(lines).map((piece) => (from += piece.length));
  const rows = lines.map((): PrintedPiece[] => []);
  let [start, row] = [0, 0];
  for (const [token, { text }] of tokens.entries()) {
    const end = start + text.length;
    for (let at = start; at < end; at = Math.min(end, ends[row]!)) {
      while (ends[row]! <= at) row += 1;
      rows[row]!.push({ text: text.slice(at - start, ends[row]! - start), token, start: at });
    }
    start = end;
  }
  return rows;
}
