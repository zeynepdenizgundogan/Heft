import type { BookContents } from '@/data';

import type { TappedWord } from '../model/tappedWord';

export interface BookPagesProps {
  title: string;
  contents: BookContents;
  /** The page to open the book at, from 0. */
  firstPage: number;
  zoom: number;
  onZoom: (zoom: number) => void;
  onTurn: (page: number) => void;
  /** The word whose sheet is open. */
  selected: TappedWord | null;
  onSelect: (word: TappedWord) => void;
}

/** Phones have no books, see `openBooks`. */
export const BookPages = (_props: BookPagesProps) => null;
