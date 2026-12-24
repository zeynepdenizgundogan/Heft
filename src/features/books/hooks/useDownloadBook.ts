import { useState } from 'react';

import { useData, type Book } from '@/data';
import { useServerCall } from '@/features/account';

import { explain } from '../model/explain';

/** Brings a book to this device. `progress` is in percent, or null when nothing is on its way. */
export function useDownloadBook(book: Book, onDone: () => void) {
  const { books, bookshelf } = useData();
  const { state, run } = useServerCall<void>();
  const [part, setPart] = useState(0);
  const download = () => {
    setPart(0);
    void run(async (session, { signal }) => {
      const contents = await bookshelf.download(session, book, { signal, onProgress: setPart });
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
