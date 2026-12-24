import type { PDFDocumentProxy } from 'pdfjs-dist';

import { placesOf, readPage, wordAt, type PageText } from '../model/pageText';
import { itemsOf } from './itemsOf';

/** The text of a page, and the invisible element of each piece of it above the picture. */
export interface TextOnPage {
  text: PageText;
  elements: HTMLElement[];
}

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Fingers are not exact. In pixels. */
const REACH = 12;

/** Puts the text of a page into `layer`, each piece where it is in the picture. */
export async function layText(
  pdf: PDFDocumentProxy,
  index: number,
  layer: HTMLElement,
  signal: AbortSignal,
): Promise<TextOnPage | null> {
  const { TextLayer } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const page = await pdf.getPage(index + 1);
  const content = await page.getTextContent();
  if (signal.aborted) return null;
  layer.replaceChildren();
  const textLayer = new TextLayer({
    textContentSource: content,
    container: layer,
    viewport: page.getViewport({ scale: 1 }),
  });
  await textLayer.render();
  return { text: readPage(itemsOf(content)), elements: textLayer.textDivs };
}

function boxOf(element: HTMLElement, start: number, end: number): DOMRect | null {
  const text = element.firstChild;
  if (!text) return null;
  const range = document.createRange();
  range.setStart(text, start);
  range.setEnd(text, end);
  return range.getBoundingClientRect();
}

const distance = (box: DOMRect, x: number, y: number) =>
  Math.hypot(Math.max(box.left - x, 0, x - box.right), Math.max(box.top - y, 0, y - box.bottom));

/** The word at a point of the screen, or null where there is none. */
export function findWord({ text, elements }: TextOnPage, x: number, y: number): number | null {
  let nearest = { distance: REACH, item: -1, offset: 0 };
  for (const [item, element] of elements.entries()) {
    const length = element.textContent.length;
    if (length === 0 || distance(element.getBoundingClientRect(), x, y) >= nearest.distance) continue;
    for (let offset = 0; offset < length; offset++) {
      const box = boxOf(element, offset, offset + 1);
      const away = box ? distance(box, x, y) : REACH;
      if (away < nearest.distance) nearest = { distance: away, item, offset };
    }
  }
  return nearest.item === -1 ? null : wordAt(text, nearest.item, nearest.offset);
}

/** Where a word is, in parts of the page. */
export function boxesOf({ text, elements }: TextOnPage, token: number, page: DOMRect): Box[] {
  return placesOf(text, token).flatMap(({ item, start, end }) => {
    const box = boxOf(elements[item]!, start, end);
    if (!box) return [];
    return {
      left: (box.left - page.left) / page.width,
      top: (box.top - page.top) / page.height,
      width: box.width / page.width,
      height: box.height / page.height,
    };
  });
}
