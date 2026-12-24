import type { PDFDocumentProxy } from 'pdfjs-dist';

import type { OriginalFile } from '@/data';
import { baseUrl } from '@/shared/lib/baseUrl';

/** `tools/make-installable.mjs` puts these files next to the app, so they work without internet. */
const FILES = `${baseUrl}/pdfjs`;
const OPTIONS = { wasmUrl: `${FILES}/wasm/`, standardFontDataUrl: `${FILES}/standard_fonts/` };

/** Loads pdf.js only when it is needed. */
async function load() {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = `${FILES}/pdf.worker.js`;
  return pdfjs;
}

/** It throws when the file is not a PDF without a password. */
export async function openPdf(file: ArrayBuffer): Promise<PDFDocumentProxy> {
  const { getDocument } = await load();
  // pdf.js takes the memory of what it gets, so it gets a copy.
  const task = getDocument({ ...OPTIONS, data: file.slice(0) });
  return task.promise.catch(async (error) => {
    await task.destroy();
    throw error;
  });
}

/** Opens a PDF on Heft's server. It gets only the places that a page needs. It can be closed before it is open. */
export function openOriginal({ length, read }: OriginalFile, onFail: (error: unknown) => void) {
  let isClosed = false;
  let close = () => {};
  const open = async () => {
    const { getDocument, PDFDataRangeTransport } = await load();
    if (isClosed) return;
    const range = new PDFDataRangeTransport(length, null);
    range.requestDataRange = (start, end) => {
      read(start, end).then((data) => range.onDataRange(start, new Uint8Array(data)), onFail);
    };
    const task = getDocument({ ...OPTIONS, range, disableAutoFetch: true, disableStream: true });
    close = () => void task.destroy();
    return task.promise;
  };
  return {
    opened: open(),
    close: () => {
      isClosed = true;
      close();
    },
  };
}
