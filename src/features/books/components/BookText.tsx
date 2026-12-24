import type { Ref, RefObject } from 'react';

import type { BookContents, BookView } from '@/data';
import type { PartMark } from '@/features/sentences';

import type { TappedWord } from '../model/tappedWord';
import type { TextPlace } from '../model/textPlace';

export interface BookTextHandle {
  /** Shows the next or the previous screen, where the book is read page by page. */
  step: (direction: 1 | -1) => void;
}

export interface BookTextProps {
  ref?: Ref<BookTextHandle>;
  title: string;
  contents: BookContents;
  view: BookView;
  fontSize: number;
  /** The page of the PDF to open the book at, from 0. */
  firstPage: number;
  /** Where the user is. When it is known already, the book opens there. */
  hereRef: RefObject<TextPlace | null>;
  onTurn: (page: number) => void;
  /** The word whose sheet is open. */
  selected: TappedWord | null;
  /** The colored pieces, by part. */
  marks: Map<number, PartMark[]>;
  onSelect: (word: TappedWord) => void;
}

/** Phones have no books, see `openBooks`. */
export const BookText = (_props: BookTextProps) => null;
