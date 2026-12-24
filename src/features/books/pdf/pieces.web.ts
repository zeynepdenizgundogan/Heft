import type { PDFPageProxy } from 'pdfjs-dist';

import type { Piece } from '../model/lines';

/** The pieces of text of a page, each where it is. */
export async function piecesOf(page: PDFPageProxy): Promise<Piece[]> {
  const { Util } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const viewport = page.getViewport({ scale: 1 });
  const { items } = await page.getTextContent();
  return items.flatMap((item) => {
    if (!('str' in item)) return [];
    const [a, b, c, d, x, y] = Util.transform(viewport.transform, item.transform) as number[];
    return {
      text: item.str,
      left: x! / viewport.width,
      right: (x! + item.width) / viewport.width,
      bottom: y! / viewport.width,
      height: Math.hypot(c!, d!) / viewport.width,
      ends: item.hasEOL,
      turned: Math.abs(b!) > Math.abs(a!),
    };
  });
}
