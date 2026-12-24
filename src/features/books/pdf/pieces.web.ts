import type { PDFPageProxy } from 'pdfjs-dist';

import { linesOf, type Line } from '../model/lines';

/** The lines of a page that has text. */
export async function textOf(page: PDFPageProxy): Promise<Line[]> {
  const { Util } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const viewport = page.getViewport({ scale: 1 });
  const { items } = await page.getTextContent();
  const pieces = items.flatMap((item) => {
    if (!('str' in item)) return [];
    const [, , c, d, x, y] = Util.transform(viewport.transform, item.transform) as number[];
    return {
      text: item.str,
      left: x! / viewport.width,
      right: (x! + item.width) / viewport.width,
      bottom: y! / viewport.width,
      height: Math.hypot(c!, d!) / viewport.width,
      ends: item.hasEOL,
    };
  });
  return linesOf(pieces);
}
