import type { PDFDocumentProxy } from 'pdfjs-dist';

import { hasText, ownTexts } from '../model/hasText';
import type { Line } from '../model/lines';
import { makeParts, type ReadPage } from '../model/makeParts';
import { darkBoxes, isOnPaper, pictureBoxes } from '../model/pictureBoxes';
import { withoutMargins } from '../model/withoutMargins';
import { cut, empty, grayOf, pictureOf } from './canvas.web';
import { openPdf } from './openPdf.web';
import { textOf } from './pieces.web';
import type { Reading, ReadOptions } from './readBook';
import { startScanner } from './scanner.web';

const WIDTH = 1400;
/** For reading the words of a picture: 300 dots per inch of paper, within reason. A point is 1/72 inch. */
const scanWidth = (points: number) => Math.min(2600, Math.max(WIDTH, (points * 300) / 72));

const wordsOf = (lines: Line[]) => lines.map(({ text }) => text).join(' ');

async function linesOfPages(pdf: PDFDocumentProxy, signal?: AbortSignal): Promise<Line[][]> {
  const pages: Line[][] = [];
  for (let number = 1; number <= pdf.numPages; number++) {
    signal?.throwIfAborted();
    const page = await pdf.getPage(number);
    pages.push(await textOf(page));
    page.cleanup();
  }
  return pages;
}

/** Makes one text with pictures of a PDF. If its pages are pictures, their words are recognized. */
export async function readBook(file: ArrayBuffer, { signal, onProgress }: ReadOptions = {}): Promise<Reading> {
  const pdf = await openPdf(file);
  let scanner: Awaited<ReturnType<typeof startScanner>> | null = null;
  try {
    const { numPages } = pdf;
    const texts = await linesOfPages(pdf, signal);
    const own = ownTexts(texts.map(wordsOf));
    const scanned = !hasText(own, numPages);
    if (scanned) {
      onProgress?.({ page: 1, pages: numPages, scanned });
      scanner = await startScanner();
    }
    const pages: ReadPage[] = [];
    const pictures: ArrayBuffer[] = [];
    for (const [index, text] of texts.entries()) {
      signal?.throwIfAborted();
      onProgress?.({ page: index + 1, pages: numPages, scanned });
      const page = await pdf.getPage(index + 1);
      const isPicture = scanner !== null && !hasText([own[index]!], 1);
      const width = isPicture ? scanWidth(page.getViewport({ scale: 1 }).width) : WIDTH;
      const { canvas, boxes } = await pictureOf(page, width, !isPicture);
      const lines = isPicture ? await scanner!.read(canvas) : text;
      const high = canvas.height / canvas.width;
      const found =
        isPicture || isOnPaper(boxes, lines, high) ? darkBoxes(grayOf(canvas), lines) : pictureBoxes(boxes, high);
      const read: ReadPage = { lines, pictures: [] };
      for (const box of found) {
        const picture = await cut(canvas, box);
        read.pictures.push({ picture: pictures.length, top: box.top, height: box.height, size: picture.size });
        pictures.push(picture.file);
      }
      pages.push(read);
      empty(canvas);
      page.cleanup();
    }
    return { pages: numPages, parts: makeParts(withoutMargins(pages)), pictures };
  } finally {
    scanner?.stop();
    await pdf.loadingTask.destroy();
  }
}
