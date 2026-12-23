import type { ContentItem } from '@/data';

export interface NextText {
  item: ContentItem;
  /** False when the text is a suggestion the user has not opened yet. */
  started: boolean;
}

export function nextText(library: ContentItem[], lastReadTextId: string | null): NextText | null {
  const lastRead = library.find((item) => item.id === lastReadTextId);
  if (lastRead) return { item: lastRead, started: true };
  const first = library[0];
  return first ? { item: first, started: false } : null;
}
