import type { BookPart } from '@/data';

export interface Reading {
  pages: number;
  parts: BookPart[];
  pictures: ArrayBuffer[];
}

export interface ReadProgress {
  /** From 1. */
  page: number;
  pages: number;
  /** Its pages are pictures, so their words have to be recognized. */
  scanned: boolean;
}

export interface ReadOptions {
  signal?: AbortSignal;
  onProgress?: (progress: ReadProgress) => void;
  /** Whether pages with exercises, tables or columns stay as they were printed. They do unless it is false. */
  printed?: boolean;
}

/** Phones have no books, see `openBooks`. */
export const readBook = async (_file: ArrayBuffer, _options?: ReadOptions): Promise<Reading> => ({
  pages: 0,
  parts: [],
  pictures: [],
});
