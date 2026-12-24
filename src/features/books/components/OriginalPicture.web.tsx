import type { PDFDocumentProxy } from 'pdfjs-dist';
import { useEffect, useRef, useState, type CSSProperties } from 'react';

import { MAX_CONTENT_WIDTH, paper } from '@/shared/theme';

import { clearPage, drawPage } from '../pdf/drawPage.web';
import { openOriginal } from '../pdf/openPdf.web';
import type { OriginalPictureProps } from './OriginalPicture';

const styles = {
  area: { flex: 1, minHeight: 0, overflow: 'auto' },
  page: { maxWidth: MAX_CONTENT_WIDTH, margin: '0 auto', backgroundColor: paper.surface },
} satisfies Record<string, CSSProperties>;

export function OriginalPicture({ original, page, onFail }: OriginalPictureProps) {
  const holder = useRef<HTMLDivElement>(null);
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);

  useEffect(() => {
    let left = false;
    let close = () => {};
    const fail = (error: unknown) => {
      if (!left) onFail(error);
    };
    openOriginal(original, fail).then((opened) => {
      close = () => void opened.loadingTask.destroy();
      if (left) close();
      else setPdf(opened);
    }, fail);
    return () => {
      left = true;
      close();
    };
  }, [original, onFail]);

  useEffect(() => (pdf ? drawPage(pdf, page, holder.current!, onFail) : undefined), [pdf, page, onFail]);
  useEffect(() => {
    const element = holder.current!;
    return () => clearPage(element);
  }, []);

  return (
    <div style={styles.area}>
      <div ref={holder} style={styles.page} />
    </div>
  );
}
