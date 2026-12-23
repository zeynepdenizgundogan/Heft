import type { ContentItem, Visibility } from './types';

type ContentInput = Omit<ContentItem, 'visibility'> & { visibility?: Visibility };

/** Creates a content item. Anything not marked otherwise is personal. */
export function defineContent(input: ContentInput): ContentItem {
  return { visibility: 'personal', ...input };
}
