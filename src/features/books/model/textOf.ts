import type { BookPart } from '@/data';

/** The words of a part. A printed page has one line below the other, a picture has none. */
export const textOf = (part: BookPart): string =>
  part.kind === 'picture' ? (part.lines ?? []).map(({ text }) => text).join('\n') : part.text;
