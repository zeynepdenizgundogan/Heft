import type { OriginalFile } from '@/data';

export interface OriginalPictureProps {
  original: OriginalFile;
  /** From 0. */
  page: number;
  onFail: (error: unknown) => void;
}

/** Phones have no books, see `openBooks`. */
export const OriginalPicture = (_props: OriginalPictureProps) => null;
