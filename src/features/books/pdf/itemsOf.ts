import type { TextContent } from 'pdfjs-dist/types/src/display/api';

import type { PageItem } from '../model/pageText';

/** The pieces of text on a page, without the marks between them. */
export const itemsOf = ({ items }: TextContent): PageItem[] => items.filter((item) => 'str' in item);
