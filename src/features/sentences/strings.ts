import type { MarkColor } from '@/data';

export const strings = {
  title: 'Sentences',
  add: 'Add to notebook',
  save: 'Save',
  saved: 'Saved',
  failed: 'It could not be saved. Try again.',
  note: 'My note (optional)',
  noteExample: 'For example: the verb is at the end',
  from: (title: string) => `From: ${title}`,
  color: 'Color in the text',
  noColor: 'No color',
  colors: {
    yellow: 'Yellow',
    green: 'Green',
    blue: 'Blue',
    red: 'Red',
    purple: 'Purple',
  } satisfies Record<MarkColor, string>,
  empty: 'No sentences yet',
  emptyHint: 'Open a text, a book or an episode. Hold a finger on it, or drag over it with the mouse. Mark as much as you want, then add it.',
  delete: (sentence: string) => `Delete: ${sentence}`,
  deleted: 'Deleted the sentence',
};
