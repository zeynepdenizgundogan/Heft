import type { PDFPageProxy } from 'pdfjs-dist';

import type { Box } from '../model/pictureBoxes';

/** Pictures are kept as if the page were this wide. That is sharp on an iPad. */
const KEPT_WIDTH = 1400;

/** Safari keeps the memory of a canvas for a while, unless it has no size. */
export function empty(canvas: HTMLCanvasElement) {
  canvas.width = 0;
  canvas.height = 0;
}

/** The page as a picture. With `findImages` it also tells where the pictures in it are. */
export async function pictureOf(page: PDFPageProxy, width: number, findImages: boolean) {
  const viewport = page.getViewport({ scale: width / page.getViewport({ scale: 1 }).width });
  const canvas = document.createElement('canvas');
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);
  const task = page.render({ canvas, viewport, recordImages: findImages });
  await task.promise;
  const corners: number[] = [...(task.imageCoordinates ?? [])];
  const high = canvas.height / canvas.width;
  const boxes: Box[] = [];
  // Each has three corners, in parts of the page: [x, y, x, y, x, y].
  for (let at = 0; at < corners.length; at += 6) {
    const [ax, ay, bx, by, cx, cy] = corners.slice(at, at + 6) as [number, number, number, number, number, number];
    const [xs, ys] = [[ax, bx, cx, bx + cx - ax], [ay, by, cy, by + cy - ay]];
    const [left, top] = [Math.min(...xs), Math.min(...ys)];
    boxes.push({ left, top: top * high, width: Math.max(...xs) - left, height: (Math.max(...ys) - top) * high });
  }
  return { canvas, boxes };
}

/** Cuts a part of a page out, as a JPEG file. */
export async function cut(from: HTMLCanvasElement, box: Box) {
  const scale = Math.min(1, KEPT_WIDTH / from.width);
  const [left, top, width, height] = [box.left, box.top, box.width, box.height].map((side) => side * from.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width! * scale);
  canvas.height = Math.round(height! * scale);
  const size = { width: canvas.width, height: canvas.height };
  canvas.getContext('2d')!.drawImage(from, left!, top!, width!, height!, 0, 0, size.width, size.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.8));
  empty(canvas);
  if (!blob) throw new Error('No picture could be made.');
  return { size, file: await blob.arrayBuffer() };
}

/** The brightness of a page, small enough to look at every pixel. */
export function grayOf(from: HTMLCanvasElement) {
  const width = 200;
  const height = Math.round((from.height / from.width) * width);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d')!;
  context.drawImage(from, 0, 0, width, height);
  const { data } = context.getImageData(0, 0, width, height);
  empty(canvas);
  const gray = new Uint8Array(width * height).map(
    (_, at) => (data[at * 4]! * 3 + data[at * 4 + 1]! * 6 + data[at * 4 + 2]!) / 10,
  );
  return { gray, width };
}
