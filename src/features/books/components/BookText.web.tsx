import { useMemo } from 'react';

import { pageOf, startOf } from '../model/pages';
import { sectionsOf } from '../model/sections';
import type { TextPlace } from '../model/textPlace';
import type { BookTextProps } from './BookText';
import { PagedText } from './PagedText.web';
import { ScrolledText } from './ScrolledText.web';

export function BookText({ contents, view, firstPage, hereRef, onTurn, ...rest }: BookTextProps) {
  const { parts } = contents;
  const sections = useMemo(() => sectionsOf(parts), [parts]);
  const props = {
    ...rest,
    parts,
    sections,
    pictures: contents.pictures,
    place: () => hereRef.current ?? startOf(parts, firstPage),
    /** At the end of the book the last page counts, also when more pages are on the screen. */
    onPlace: (place: TextPlace, isEnd: boolean) => {
      hereRef.current = place;
      onTurn(pageOf(parts, isEnd ? { part: parts.length - 1, word: Infinity } : place));
    },
  };
  return view === 'pages' ? <PagedText {...props} /> : <ScrolledText {...props} />;
}
