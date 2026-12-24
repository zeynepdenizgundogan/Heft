import type { PDFDocumentProxy } from 'pdfjs-dist';
import { useEffect, useState } from 'react';

import { useAsyncError } from '@/shared/lib/useAsyncError';

import { layOut, type Layout } from '../model/layout';
import { openPdf } from '../pdf/openPdf.web';

/** Between two pages, in widths of a page. */
const GAP = 0.02;

interface OpenedPdf {
  pdf: PDFDocumentProxy;
  layout: Layout;
  /** The width of each page in its own points. */
  points: number[];
}

/** Opens a PDF, and measures its pages. Null until that is done. */
export function usePdf(file: ArrayBuffer): OpenedPdf | null {
  const [opened, setOpened] = useState<OpenedPdf | null>(null);
  const fail = useAsyncError();
  useEffect(() => {
    let left = false;
    let close = () => {};
    const open = async () => {
      const pdf = await openPdf(file);
      close = () => void pdf.loadingTask.destroy();
      if (left) return close();
      const numbers = Array.from({ length: pdf.numPages }, (_, index) => index + 1);
      const pages = await Promise.all(numbers.map((number) => pdf.getPage(number)));
      const sizes = pages.map((page) => page.getViewport({ scale: 1 }));
      if (!left) setOpened({ pdf, layout: layOut(sizes, GAP), points: sizes.map(({ width }) => width) });
    };
    open().catch((error: unknown) => {
      if (!left) fail(error);
    });
    return () => {
      left = true;
      close();
    };
  }, [file, fail]);
  return opened;
}
