import { memo, useCallback, useMemo, type CSSProperties } from 'react';

import type { BookPart } from '@/data';
import { ParagraphView, parseText, type Paragraph } from '@/features/reader';
import type { PartMark } from '@/features/sentences';
import { spacing, TOUCH_TARGET } from '@/shared/theme';

import type { Size } from '../hooks/useSize.web';
import { printedTokens } from '../model/printedText';
import type { Section } from '../model/sections';
import type { TappedWord } from '../model/tappedWord';
import { strings } from '../strings';
import { Picture } from './Picture.web';
import { PrintedPage } from './PrintedPage.web';

const HEADING_SIZE = 1.3;
/** A picture has twice the pixels, for sharp screens. */
const PIXELS = 2;

const styles = {
  part: { marginBottom: spacing.l },
  heading: { marginBottom: spacing.l, breakInside: 'avoid', breakAfter: 'avoid' },
  picture: { display: 'block', margin: `0 auto ${spacing.l}px`, breakInside: 'avoid' },
} satisfies Record<string, CSSProperties>;

interface SectionTextProps {
  section: Section;
  parts: BookPart[];
  /** All pictures of the book. */
  pictures: ArrayBuffer[];
  fontSize: number;
  /** Pictures are not larger than this. */
  room: Size;
  selected: TappedWord | null;
  marks: Map<number, PartMark[]>;
  onSelect: (word: TappedWord) => void;
}

/** Some paragraphs, pictures and printed pages of a book. */
export const SectionText = memo(function SectionText(props: SectionTextProps) {
  const { section, parts, pictures, fontSize, room, selected, marks, onSelect } = props;
  const paragraphs = useMemo(
    () =>
      parts
        .slice(section.start, section.end)
        .map((part): Paragraph =>
          part.kind === 'picture' ? printedTokens(part.lines ?? []) : (parseText(part.text)[0] ?? []),
        ),
    [parts, section],
  );
  const select = useCallback(
    (part: number, token: number) => onSelect({ part, tokens: paragraphs[part - section.start]!, token }),
    [paragraphs, section, onSelect],
  );
  return paragraphs.map((paragraph, position) => {
    const index = section.start + position;
    const part = parts[index]!;
    if (part.kind === 'picture') {
      const { lines } = part;
      const below = spacing.l + (lines ? TOUCH_TARGET : 0);
      const scale = Math.min(1 / PIXELS, room.width / part.width, (room.height - below) / part.height);
      const size = { width: part.width * scale, height: part.height * scale };
      const file = pictures[part.picture]!;
      return (
        <div key={index} data-place={index} style={{ ...styles.picture, width: lines ? undefined : size.width }}>
          {lines ? (
            <PrintedPage
              index={index}
              number={part.page + 1}
              lines={lines}
              file={file}
              tokens={paragraph}
              {...size}
              roomWidth={room.width}
              selectedToken={selected?.part === index ? selected.token : null}
              marks={marks.get(index)}
              onSelect={select}
            />
          ) : (
            <Picture file={file} alt={strings.picture} {...size} />
          )}
        </div>
      );
    }
    const isHeading = part.kind === 'heading';
    return (
      <div
        key={index}
        data-place={index}
        style={isHeading ? styles.heading : styles.part}
        {...(isHeading && { role: 'heading', 'aria-level': 2 })}>
        <ParagraphView
          paragraph={paragraph}
          index={index}
          fontSize={isHeading ? fontSize * HEADING_SIZE : fontSize}
          selectedToken={selected?.part === index ? selected.token : null}
          marks={marks.get(index)}
          onSelect={select}
        />
      </div>
    );
  });
});
