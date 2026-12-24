import { memo, useCallback, useEffect, useMemo, useRef, type CSSProperties } from 'react';

import type { BookPart } from '@/data';
import { ParagraphView, parseText, type Paragraph } from '@/features/reader';
import type { PartMark } from '@/features/sentences';
import { spacing } from '@/shared/theme';

import type { Size } from '../hooks/useSize.web';
import type { Section } from '../model/sections';
import type { TappedWord } from '../model/tappedWord';
import { strings } from '../strings';

const HEADING_SIZE = 1.3;
/** A picture has twice the pixels, for sharp screens. */
const PIXELS = 2;

const styles = {
  part: { marginBottom: spacing.l },
  heading: { marginBottom: spacing.l, breakInside: 'avoid', breakAfter: 'avoid' },
  picture: { display: 'block', margin: `0 auto ${spacing.l}px`, breakInside: 'avoid' },
} satisfies Record<string, CSSProperties>;

/** The size is known before the picture is there, so the text around it does not move. */
function Picture({ file, width, height }: Size & { file: ArrayBuffer }) {
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const address = URL.createObjectURL(new Blob([file], { type: 'image/jpeg' }));
    image.current!.src = address;
    return () => URL.revokeObjectURL(address);
  }, [file]);
  return <img ref={image} alt={strings.picture} width={width} height={height} />;
}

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

/** Some paragraphs and pictures of a book. */
export const SectionText = memo(function SectionText(props: SectionTextProps) {
  const { section, parts, pictures, fontSize, room, selected, marks, onSelect } = props;
  const paragraphs = useMemo(
    () =>
      parts
        .slice(section.start, section.end)
        .map((part): Paragraph => (part.kind === 'picture' ? [] : (parseText(part.text)[0] ?? []))),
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
      const scale = Math.min(1 / PIXELS, room.width / part.width, (room.height - spacing.l) / part.height);
      const size = { width: part.width * scale, height: part.height * scale };
      return (
        <div key={index} data-place={index} style={{ ...styles.picture, ...size }}>
          <Picture file={pictures[part.picture]!} {...size} />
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
