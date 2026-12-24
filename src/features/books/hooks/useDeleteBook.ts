import { useData } from '@/data';
import { useServerCall } from '@/features/account';

import { explain } from '../model/explain';

/** Deletes a book everywhere, or only its download from this device. */
export function useDeleteBook(bookId: string) {
  const { books, bookshelf } = useData();
  const { state, run } = useServerCall<void>();
  return {
    deleting: state.status === 'busy',
    problem: state.status === 'failed' ? explain(state.error) : null,
    removeDownload: (onDone: () => void) =>
      void run(async () => {
        await books?.removeFile(bookId);
        onDone();
      }),
    deleteEverywhere: (onDone: () => void) =>
      void run(async (session, { signal }) => {
        await bookshelf.delete(session, bookId);
        await books?.update([], [bookId]);
        // The user may have left the book meanwhile.
        if (!signal?.aborted) onDone();
      }),
  };
}
