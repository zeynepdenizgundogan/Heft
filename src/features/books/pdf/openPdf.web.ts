import type { PDFDocumentProxy } from 'pdfjs-dist';

import { baseUrl } from '@/shared/lib/baseUrl';

/** `tools/make-installable.mjs` puts these files next to the app, so they work without internet. */
const FILES = `${baseUrl}/pdfjs`;

/** Loads pdf.js only when a book is opened. It throws when the file is not a PDF without a password. */
export async function openPdf(file: ArrayBuffer): Promise<PDFDocumentProxy> {
  const { getDocument, GlobalWorkerOptions } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  GlobalWorkerOptions.workerSrc = `${FILES}/pdf.worker.js`;
  // pdf.js takes the memory of what it gets, so it gets a copy.
  return getDocument({
    data: file.slice(0),
    wasmUrl: `${FILES}/wasm/`,
    standardFontDataUrl: `${FILES}/standard_fonts/`,
  }).promise;
}
