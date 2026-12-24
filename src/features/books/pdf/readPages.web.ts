import { readPage } from '../model/pageText';
import { itemsOf } from './itemsOf';
import { openPdf } from './openPdf.web';

/** The text of each page. */
export async function readPages(file: ArrayBuffer): Promise<string[]> {
  const pdf = await openPdf(file);
  try {
    const pages: string[] = [];
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number);
      pages.push(readPage(itemsOf(await page.getTextContent())).text);
      page.cleanup();
    }
    return pages;
  } finally {
    await pdf.loadingTask.destroy();
  }
}
