import type { CSSProperties } from 'react';

import type { BookPart } from '@/data';
import { MAX_CONTENT_WIDTH, spacing } from '@/shared/theme';

import type { Section } from '../model/sections';
import type { TextPlace } from '../model/textPlace';
import type { BookTextProps } from './BookText';

/** The same for both ways to read. */
export interface TextProps extends Pick<BookTextProps, 'ref' | 'title' | 'fontSize' | 'selected' | 'marks' | 'onSelect'> {
  parts: BookPart[];
  sections: Section[];
  pictures: ArrayBuffer[];
  /** Where the user is. */
  place: () => TextPlace;
  /** Called after the user moved. */
  onPlace: (place: TextPlace, isEnd: boolean) => void;
}

/** After this long without scrolling, the text has come to rest. */
export const REST_MS = 150;

export const areaStyle: CSSProperties = {
  flex: 1,
  minHeight: 0,
  width: `calc(100% - ${2 * spacing.l}px)`,
  maxWidth: MAX_CONTENT_WIDTH,
  margin: '0 auto',
};
