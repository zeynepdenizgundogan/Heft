import { useState } from 'react';

import { ServerError, useData, type Book, type BookContents, type UnreadBook } from '@/data';
import { useServerCall } from '@/features/account';

import { explain, UnreadableError } from '../model/explain';
import { readBook } from '../pdf/readBook';

/** For a book that was added before Heft had a reader. Its colors are at places of the text, so it stays text. */
async function readNow({ file, glossary }: UnreadBook, signal?: AbortSignal): Promise<BookContents> {
  try {
    const { parts, pictures } = await readBook(file, { signal, printed: false });
    return { parts, pictures, glossary };
  } catch (error) {
    throw error instanceof ServerError ? error : new UnreadableError();
  }
}

/** Brings a book to this device. `progress` is in percent, or null when nothing is on its way. */
export function useDownloadBook(book: Book, onDone: () => void) {
  const { books, bookshelf } = useData();
  const { state, run } = useServerCall<void>();
  const [part, setPart] = useState(0);
  const download = () => {
    setPart(0);
    void run(async (session, { signal }) => {
      const got = await bookshelf.download(session, book, { signal, onProgress: setPart });
      const contents = 'parts' in got ? got : await readNow(got, signal);
      if (signal?.aborted) return;
      await books?.add(book, contents);
      onDone();
    });
  };
  return {
    download,
    progress: state.status === 'busy' ? Math.round(part * 100) : null,
    problem: state.status === 'failed' ? explain(state.error) : null,
  };
}
