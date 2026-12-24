/** One line, with single spaces. */
export const clean = (text: string) => text.normalize('NFC').trim().replace(/\s+/g, ' ');

/** Notes may have several lines. */
export const cleanNotes = (notes = '') => notes.normalize('NFC').trim();
