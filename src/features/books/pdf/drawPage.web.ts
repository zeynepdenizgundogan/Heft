import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';

/** iPhones and iPads refuse larger canvases, and several pages are drawn at once. */
const MOST_PIXELS = 12_000_000;

/** Draws a page as wide as `width` into `holder`. The old picture stays until the new one is ready. */
export function drawPage(
  pdf: PDFDocumentProxy,
  index: number,
  holder: HTMLElement,
  width: number,
  onFail: (error: unknown) => void,
): () => void {
  let stopped = false;
  let task: RenderTask | undefined;
  const draw = async () => {
    const page = await pdf.getPage(index + 1);
    if (stopped) return;
    const size = page.getViewport({ scale: 1 });
    const most = Math.sqrt(MOST_PIXELS / (size.width * size.height));
    const viewport = page.getViewport({ scale: Math.min((width / size.width) * devicePixelRatio, most) });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    canvas.style.cssText = 'display: block; width: 100%; height: 100%';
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

/** Safari keeps the memory of a canvas for a while, unless it has no size. */
function empty(canvas: HTMLCanvasElement) {
  canvas.width = 0;
  canvas.height = 0;
}

export function clearPage(holder: HTMLElement) {
  for (const canvas of holder.querySelectorAll('canvas')) empty(canvas);
  holder.replaceChildren();
}
