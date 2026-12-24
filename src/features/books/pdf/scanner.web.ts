import { ServerError } from '@/data';
import { baseUrl } from '@/shared/lib/baseUrl';

import type { Line, Piece } from '../model/lines';
import { scannedLines, scannedPieces } from '../model/scannedLines';

/** From `tools/make-installable.mjs`. They are not kept for reading without internet, because they are large. */
const FILES = `${baseUrl}/tesseract`;
const ONLY_NEW_MODEL = 1;

/** Recognizes the words in a picture of a page. Everything happens on this device. */
export async function startScanner() {
  const { createWorker, PSM } = await import('tesseract.js');
  const address = new URL(FILES, location.href).href;
  let worker;
  try {
    worker = await createWorker('deu', ONLY_NEW_MODEL, {
      workerPath: `${address}/worker.min.js`,
      corePath: `${address}/tesseract-core-simd-lstm.wasm.js`,
      langPath: address,
      workerBlobURL: false,
      cacheMethod: 'none',
    });
  } catch {
    // Its files did not arrive.
    throw new ServerError('offline');
  }
  const { setParameters, recognize, terminate } = worker;
  await setParameters({ tessedit_pageseg_mode: PSM.AUTO });
  return {
    async read(canvas: HTMLCanvasElement): Promise<{ lines: Line[]; pieces: Piece[] }> {
      const { data } = await recognize(canvas, {}, { blocks: true, text: false });
      return { lines: scannedLines(data.blocks, canvas.width), pieces: scannedPieces(data.blocks, canvas.width) };
    },
    stop: () => void terminate(),
  };
}
