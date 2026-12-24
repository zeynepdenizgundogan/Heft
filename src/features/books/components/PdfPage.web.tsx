import type { PDFDocumentProxy } from 'pdfjs-dist';
import { memo, useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';

import { useAsyncError } from '@/shared/lib/useAsyncError';
import { paper } from '@/shared/theme';

import type { TappedWord } from '../model/tappedWord';
import { clearPage, drawPage } from '../pdf/drawPage.web';
import { boxesOf, findWord, layText, type Box, type TextOnPage } from '../pdf/textOnPage.web';

interface PdfPageProps {
  pdf: PDFDocumentProxy;
  /** From 0. */
  index: number;
  top: number;
  width: number;
  height: number;
  /** The width to draw the picture for. It follows `width` after a zoom. */
  sharpWidth: number;
  /** The width of the page in its own points. */
  points: number;
  selectedToken: number | null;
  onSelect: (word: TappedWord) => void;
}

const percent = (part: number) => `${part * 100}%`;
const styles = {
  page: { position: 'absolute', left: 0, overflow: 'hidden', backgroundColor: paper.background },
  picture: { position: 'absolute', inset: 0 },
  // The page stays readable through the mark. A page is white in the dark theme too.
  mark: { position: 'absolute', backgroundColor: paper.highlight, mixBlendMode: 'multiply' },
} satisfies Record<string, CSSProperties>;

/** One page: its picture, and above that its invisible text. */
export const PdfPage = memo(function PdfPage(props: PdfPageProps) {
  const { pdf, index, top, width, height, sharpWidth, points, selectedToken, onSelect } = props;
  const picture = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const words = useRef<TextOnPage | null>(null);
  const [mark, setMark] = useState<{ token: number; boxes: Box[] } | null>(null);
  const fail = useAsyncError();

  useEffect(() => drawPage(pdf, index, picture.current!, sharpWidth, fail), [pdf, index, sharpWidth, fail]);
  useEffect(() => {
    const holder = picture.current!;
    return () => clearPage(holder);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    layText(pdf, index, layer.current!, controller.signal)
      .then((text) => (words.current = text))
      .catch((error: unknown) => {
        if (!controller.signal.aborted) fail(error);
      });
    return () => controller.abort();
  }, [pdf, index, fail]);

  const tap = ({ clientX, clientY, currentTarget }: MouseEvent<HTMLElement>) => {
    // The end of selecting text with a mouse is not a tap.
    if (!words.current || getSelection()?.isCollapsed === false) return;
    const token = findWord(words.current, clientX, clientY);
    if (token === null) return;
    setMark({ token, boxes: boxesOf(words.current, token, currentTarget.getBoundingClientRect()) });
    onSelect({ page: index, tokens: words.current.text.tokens, token });
  };

  const scale = { '--total-scale-factor': width / points };
  return (
    <div style={{ ...styles.page, ...scale, top, width, height }} onClick={tap}>
      <div ref={picture} style={styles.picture} />
      {mark?.token === selectedToken &&
        mark?.boxes.map((box, position) => (
          <div
            key={position}
            data-testid="open-word"
            style={{
              ...styles.mark,
              left: percent(box.left),
              top: percent(box.top),
              width: percent(box.width),
              height: percent(box.height),
            }}
          />
        ))}
      <div ref={layer} className="pdf-text" lang="de" />
    </div>
  );
});
