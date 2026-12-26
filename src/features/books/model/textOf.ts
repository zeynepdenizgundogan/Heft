import type { BookPart } from '@/data';

import { printedText } from './printedText';

/** The words of a part. A picture has none. */
export const textOf = (part: BookPart): string =>
  part.kind === 'picture' ? printedText(part.lines ?? []) : part.text;
