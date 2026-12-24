import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';

import { empty } from './canvas.web';

/** iPhones and iPads refuse larger canvases. */
const MOST_PIXELS = 12_000_000;
/** Sharp also after zooming in with two fingers. */
const SHARP = 2;

/** Draws a page as wide as `holder`. The old picture stays until the new one is ready. */
export function drawPage(
  pdf: PDFDocumentProxy,
  index: number,
  holder: HTMLElement,
  onFail: (error: unknown) => void,
): () => void {
  let stopped = false;
  let task: RenderTask | undefined;
  const draw = async () => {
    const page = await pdf.getPage(index + 1);
    if (stopped) return;
    const size = page.getViewport({ scale: 1 });
    const most = Math.sqrt(MOST_PIXELS / (size.width * size.height));
    const wanted = (holder.clientWidth / size.width) * devicePixelRatio * SHARP;
    const viewport = page.getViewport({ scale: Math.min(wanted, most) });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    canvas.style.cssText = 'display: block; width: 100%';
    task = page.render({ canvas, viewport });
    try {
      await task.promise;
    } catch (error) {
      empty(canvas);
      throw error;
    } finally {
      // Otherwise pdf.js keeps the pictures of every page that was ever on the screen.
      page.cleanup();
    }
    if (stopped) return empty(canvas);
    clearPage(holder);
    holder.append(canvas);
  };
  draw().catch((error: unknown) => {
    if (!stopped) onFail(error);
  });
  return () => {
    stopped = true;
    task?.cancel();
  };
}

export function clearPage(holder: HTMLElement) {
  for (const canvas of holder.querySelectorAll('canvas')) empty(canvas);
  holder.replaceChildren();
}
