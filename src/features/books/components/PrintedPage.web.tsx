import { memo, useMemo, useState, type CSSProperties, type TouchEvent } from 'react';
import { View } from 'react-native';

import type { BookPart, PrintedLine } from '@/data';
import type { Paragraph } from '@/features/reader';
import { colorOf, isMarking, markablePart, type PartMark } from '@/features/sentences';
import { paper, TOUCH_TARGET } from '@/shared/theme';
import { IconButton } from '@/shared/ui';

import type { Size } from '../hooks/useSize.web';
import { inLines } from '../model/printedPage';
import { strings } from '../strings';
import { Picture } from './Picture.web';

const ENLARGED = 2;
/** How much of a letter is above the line it stands on. */
const ABOVE = 0.85;
const FONT = 'sans-serif';

const styles = {
  window: { overscrollBehaviorX: 'contain', touchAction: 'pan-x pan-y pinch-zoom' },
  page: { position: 'relative' },
  // The colors are behind the printed letters.
  words: { position: 'absolute', inset: 0, mixBlendMode: 'multiply', color: 'transparent', fontFamily: FONT },
  line: { position: 'absolute', whiteSpace: 'pre', lineHeight: 1, transformOrigin: '0 0' },
  word: { cursor: 'pointer' },
  button: { display: 'flex', justifyContent: 'center', height: TOUCH_TARGET },
} satisfies Record<string, CSSProperties>;

let context: CanvasRenderingContext2D | null = null;
/** How wide our letters are, in heights of the letters. */
function widthOf(text: string): number {
  context ??= document.createElement('canvas').getContext('2d')!;
  context.font = `100px ${FONT}`;
  return context.measureText(text).width / 100;
}

/** Puts our invisible letters exactly on the printed ones. */
function placeOf({ text, left, right, bottom, height }: PrintedLine, width: number): CSSProperties {
  const letters = height * width;
  return {
    left: left * width,
    top: bottom * width - ABOVE * letters,
    fontSize: letters,
    transform: `scaleX(${(right - left) / (widthOf(text) * height)})`,
  };
}

const stop = (event: TouchEvent) => event.stopPropagation();

interface PrintedPageProps {
  index: number;
  part: Extract<BookPart, { kind: 'picture' }> & { lines: PrintedLine[] };
  file: ArrayBuffer;
  tokens: Paragraph;
  size: Size;
  /** Null unless the tapped word is on this page. */
  selectedToken: number | null;
  marks?: PartMark[];
  onSelect: (part: number, token: number) => void;
}

/** A page that stays as it was printed, with its words above it, so they can be tapped and marked. */
export const PrintedPage = memo(function PrintedPage(props: PrintedPageProps) {
  const { index, part, file, tokens, size, selectedToken, marks, onSelect } = props;
  const [enlarged, setEnlarged] = useState(false);
  const lines = useMemo(() => inLines(tokens), [tokens]);
  const scale = enlarged ? ENLARGED : 1;
  const page = { width: size.width * scale, height: size.height * scale };
  const number = part.page + 1;
  const select = (token: number) => {
    if (!isMarking()) onSelect(index, token);
  };
  const colorAt = (start: number, { text, token }: { text: string; token: number }) => {
    if (token === selectedToken) return paper.highlight;
    const color = colorOf(marks, start, start + text.length);
    return color && paper[color];
  };

  let start = 0;
  return (
    <>
      <div
        style={{ ...styles.window, ...size, overflow: enlarged ? 'auto' : 'hidden' }}
        // A finger moves an enlarged page. It must not turn it.
        {...(enlarged && { onTouchStart: stop, onTouchEnd: stop })}>
        <div style={{ ...styles.page, ...page }}>
          <Picture file={file} alt={strings.printedPage(number)} {...page} />
          <View {...markablePart(index)} accessibilityLanguage="de" style={styles.words as object}>
            {lines.map((pieces, row) => (
              <span key={row} style={{ ...styles.line, ...placeOf(part.lines[row]!, page.width) }}>
                {pieces.map((piece) => {
                  const backgroundColor = colorAt(start, piece);
                  start += piece.text.length;
                  return tokens[piece.token]!.isWord ? (
                    <span
                      key={piece.token}
                      role="link"
                      tabIndex={0}
                      style={{ ...styles.word, backgroundColor }}
                      onClick={() => select(piece.token)}
                      onKeyDown={({ key }) => key === 'Enter' && select(piece.token)}>
                      {piece.text}
                    </span>
                  ) : (
                    <span key={piece.token} style={{ backgroundColor }}>
                      {piece.text}
                    </span>
                  );
                })}
                {row < lines.length - 1 && ((start += 1), '\n')}
              </span>
            ))}
          </View>
        </div>
      </div>
      <div style={styles.button}>
        <IconButton
          icon={enlarged ? 'zoom-out' : 'zoom-in'}
          label={enlarged ? strings.showAll(number) : strings.enlarge(number)}
          onPress={() => setEnlarged(!enlarged)}
        />
      </div>
    </>
  );
});
