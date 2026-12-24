import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';

import { AppText } from '@/shared/ui';

import { usePdf } from '../hooks/usePdf.web';
import { usePinch, type Point } from '../hooks/usePinch.web';
import { useScreenWidth } from '../hooks/useScreenWidth.web';
import { useSettled } from '../hooks/useSettled';
import { pageAt, pagesNear } from '../model/layout';
import { scrollAfterZoom } from '../model/zoom';
import { TEXT_LAYER_CSS } from '../pdf/textLayerCss.web';
import { strings } from '../strings';
import type { BookPagesProps } from './BookPages';
import { PdfPage } from './PdfPage.web';

/** On a computer a page as wide as the screen would be too large to read. */
const WIDEST_PAGE = 900;

const styles = {
  // One finger scrolls. Two fingers are for `usePinch`.
  area: { flex: 1, minHeight: 0, overflow: 'auto', touchAction: 'pan-x pan-y', overscrollBehavior: 'contain' },
  column: { position: 'relative', margin: '0 auto' },
} satisfies Record<string, CSSProperties>;

/** The pages below each other. Only those near the screen are drawn. */
export function BookPages(props: BookPagesProps) {
  const { title, contents, firstPage, zoom, onZoom, onTurn, selected, onSelect } = props;
  const area = useRef<HTMLDivElement>(null);
  const opened = usePdf(contents.file);
  const screen = useScreenWidth(area);
  const [[first, last], setNear] = useState([firstPage, firstPage]);
  const width = screen && Math.min(screen, WIDEST_PAGE) * zoom;
  const sharpWidth = useSettled(width) ?? width;
  const around = useRef<Point | null>(null);
  const shownWidth = useRef<number | null>(null);
  const currentPage = useRef<number | null>(null);

  const zoomAround = useCallback(
    (next: number, point: Point) => {
      around.current = point;
      onZoom(next);
    },
    [onZoom],
  );
  usePinch(area, zoom, zoomAround);

  const look = useCallback(() => {
    const element = area.current;
    if (!element || !opened || !width) return;
    const top = element.scrollTop / width;
    const height = element.clientHeight / width;
    const [from, to] = pagesNear(opened.layout, top - height, height * 3);
    setNear((near) => (near[0] === from && near[1] === to ? near : [from, to]));
    const page = pageAt(opened.layout, top, height);
    // Opening a book is not turning a page, even where the place can't be at the top.
    if (currentPage.current !== null && currentPage.current !== page) onTurn(page);
    currentPage.current = page;
  }, [opened, width, onTurn]);

  // Keeps the same place of the page on the screen after a zoom, or after the device was turned.
  useLayoutEffect(() => {
    const element = area.current;
    if (!element || !opened || !width) return;
    const before = shownWidth.current;
    shownWidth.current = width;
    if (before === null) {
      element.scrollTop = (opened.layout.pages[firstPage]?.top ?? 0) * width;
    } else if (before !== width) {
      const { clientWidth, clientHeight, scrollLeft, scrollTop } = element;
      const { left, top } = scrollAfterZoom({
        scroll: { left: scrollLeft, top: scrollTop },
        around: around.current ?? { x: clientWidth / 2, y: clientHeight / 2 },
        screen: clientWidth,
        before,
        after: width,
      });
      element.scrollTo({ left, top, behavior: 'instant' });
    }
    around.current = null;
    // At the top nothing scrolls, but another number of pages may fit now.
    look();
  }, [opened, width, firstPage, look]);

  return (
    <div ref={area} role="region" aria-label={title} tabIndex={0} style={styles.area} onScroll={look}>
      <style>{TEXT_LAYER_CSS}</style>
      {!opened && <AppText style={{ textAlign: 'center' }}>{strings.opening}</AppText>}
      {opened && width && sharpWidth && (
        <div style={{ ...styles.column, width, height: opened.layout.height * width }}>
          {opened.layout.pages.slice(first, last + 1).map(({ top, height }, position) => (
            <PdfPage
              key={first + position}
              pdf={opened.pdf}
              index={first + position}
              top={top * width}
              width={width}
              height={height * width}
              sharpWidth={sharpWidth}
              points={opened.points[first + position]!}
              selectedToken={selected?.page === first + position ? selected.token : null}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
}
