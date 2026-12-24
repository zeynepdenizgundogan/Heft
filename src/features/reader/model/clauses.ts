import type { Token } from './parseText';

/** "3." in a date, "9:30" and "2,5". Their marks end nothing. */
const NUMBER_MARKS = /\p{N}+(?:[.,:](?=\p{N})|\.(?=\s))/gu;
const OPENING_MARK = /^\s+["„“»«‘(]/u;
const JOINS = new Set(['und', 'oder', 'aber', 'sondern', 'denn']);

const isBreak = (token: Token): boolean =>
  !token.isWord && /[,;:.!?–—]/.test(token.text.replace(NUMBER_MARKS, ''));

export const breakBetween = (tokens: Token[], from: number, to: number): boolean =>
  tokens.slice(from, to).some(isBreak);

/** Whether the next word follows at once, or after an opening quote. A number counts as a word. */
export function goesOn(tokens: Token[], index: number): boolean {
  const between = tokens[index + 1]?.text ?? '';
  if (/^\s*\p{N}/u.test(between) || OPENING_MARK.test(between)) return true;
  return between.trim() === '' && tokens[index + 2] !== undefined;
}

export const endsClause = (tokens: Token[], index: number): boolean =>
  !goesOn(tokens, index) || JOINS.has(tokens[index + 2]?.text ?? '');

/** Where the other words of the clause around `index` are, the nearest first. */
export function clauseAround(tokens: Token[], index: number): number[] {
  const start = tokens.findLastIndex((token, at) => at < index && isBreak(token)) + 1;
  const after = tokens.findIndex((token, at) => at > index && isBreak(token));
  const end = after === -1 ? tokens.length : after;
  return tokens
    .map((_, at) => at)
    .filter((at) => at >= start && at < end && at !== index && tokens[at]!.isWord)
    .sort((a, b) => Math.abs(a - index) - Math.abs(b - index));
}
