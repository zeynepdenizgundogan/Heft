/** The hyphen may be one of three signs, and may have a space after it. */
const DIVIDED = /(?<=\p{L})[-\u00AD\u2010]\s*$/u;
/** "Vor- und Nachteile" is not a divided word. */
const NOT_THE_REST = /^(und|oder|bis|bzw|sowie)(?!\p{L})/u;

/** Joins lines to one text. Words divided at the end of a line become whole. */
export function joinLines(lines: string[]): string {
  const joined = lines.reduce((text, line) => {
    const next = line.trim();
    if (!DIVIDED.test(text)) return `${text} ${next}`;
    if (!/^\p{Ll}/u.test(next)) return text.trimEnd() + next;
    return NOT_THE_REST.test(next) ? `${text} ${next}` : text.replace(DIVIDED, '') + next;
  }, '');
  return joined.replaceAll('\u00AD', '').replace(/\s+/g, ' ').trim();
}
