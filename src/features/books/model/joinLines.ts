/** The hyphen may be one of three signs, and may have a space after it. */
const DIVIDED = /(?<=\p{L})[-\u00AD\u2010]\s*$/u;
/** "Vor- und Nachteile" is not a divided word. */
const NOT_THE_REST = /^(und|oder|bis|bzw|sowie)(?!\p{L})/u;

/** Whether a word begins at the end of `line` and ends at the start of `next`. */
export const isDivided = (line: string, next: string): boolean =>
  DIVIDED.test(line) && /^\p{Ll}/u.test(next) && !NOT_THE_REST.test(next);

export const withoutHyphen = (line: string): string => line.replace(DIVIDED, '');

/** Joins lines to one text. Words divided at the end of a line become whole. */
export function joinLines(lines: string[]): string {
  const joined = lines.reduce((text, line) => {
    const next = line.trim();
    if (isDivided(text, next)) return withoutHyphen(text) + next;
    return DIVIDED.test(text) && !/^\p{Ll}/u.test(next) ? text.trimEnd() + next : `${text} ${next}`;
  }, '');
  return joined.replaceAll('\u00AD', '').replace(/\s+/g, ' ').trim();
}
