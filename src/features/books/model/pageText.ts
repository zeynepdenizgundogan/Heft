import { parseText, type Paragraph } from '@/features/reader';

/** A piece of a line, as pdf.js gives it. */
export interface PageItem {
  str: string;
  /** Whether the line ends after it. */
  hasEOL: boolean;
}

/** A part of an item: the characters from `start` to `end`. */
export interface Place {
  item: number;
  start: number;
  end: number;
}

export interface PageText {
  text: string;
  tokens: Paragraph;
  /** Where each item begins and ends in the text. Without its first spaces, it begins before 0. */
  items: { start: number; end: number }[];
}

/** The hyphen may be one of three signs, and may have a space after it. */
const DIVIDED = /(?<=\p{L})[-\u00AD\u2010]\s*$/u;
/** "Vor- und Nachteile" is not a divided word. */
const NOT_THE_REST = /^(und|oder|bis|bzw|sowie)(?!\p{L})/u;

/** Joins the lines of a page to one text. Words divided at the end of a line become whole. */
export function readPage(lines: PageItem[]): PageText {
  let text = '';
  let newLine = false;
  const items: PageText['items'] = [];
  for (const { str, hasEOL } of lines) {
    if (str.trim() === '') {
      if (str !== '' && text !== '' && !newLine) text += str;
      items.push({ start: text.length, end: text.length });
      newLine ||= hasEOL;
      continue;
    }
    let joined = false;
    if (newLine && DIVIDED.test(text)) {
      const next = str.trimStart();
      const rest = /^\p{Ll}/u.test(next);
      joined = !rest || !NOT_THE_REST.test(next);
      if (rest && joined) {
        text = text.replace(DIVIDED, '');
        for (const item of items) item.end = Math.min(item.end, text.length);
      }
    }
    if (newLine && !joined && text !== '' && !text.endsWith(' ')) text += ' ';
    const skipped = text === '' || joined ? str.length - str.trimStart().length : 0;
    const start = text.length - skipped;
    text += str.slice(skipped);
    items.push({ start, end: text.length });
    newLine = hasEOL;
  }
  return { text, tokens: parseText(text)[0] ?? [], items };
}

/** The index of the word at a place in an item. Null between words. */
export function wordAt({ tokens, items }: PageText, item: number, offset: number): number | null {
  const at = (items[item]?.start ?? -1) + offset;
  let before: number | null = null;
  let start = 0;
  for (const [index, { text, isWord }] of tokens.entries()) {
    const end = start + text.length;
    if (isWord && start <= at && at < end) return index;
    if (isWord && at === end) before = index;
    start = end;
  }
  return before;
}

/** Where a word stands on the page. A divided one is in two items. */
export function placesOf({ tokens, items }: PageText, token: number): Place[] {
  const start = tokens.slice(0, token).reduce((length, { text }) => length + text.length, 0);
  const end = start + (tokens[token]?.text.length ?? 0);
  return items.flatMap((item, index) => {
    const from = Math.max(start, item.start);
    const to = Math.min(end, item.end);
    return from < to ? [{ item: index, start: from - item.start, end: to - item.start }] : [];
  });
}
