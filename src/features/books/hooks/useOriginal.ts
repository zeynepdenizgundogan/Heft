import { useCallback, useEffect, useState } from 'react';

import { ServerError, useData, type Book, type OriginalFile } from '@/data';
import { useServerCall } from '@/features/account';

import { explain } from '../model/explain';
import { strings } from '../strings';

/** Reaches the PDF of a book on Heft's server. `fail` is for an error while it is read. */
export function useOriginal(book: Book) {
  const { bookshelf } = useData();
  const { state, run } = useServerCall<OriginalFile>();
  const [lost, setLost] = useState<unknown>(null);
  const ask = useCallback(
    () => void run((session, { signal }) => bookshelf.original(session, book, signal)),
    [run, bookshelf, book],
  );
  useEffect(ask, [ask]);
  const error = state.status === 'failed' ? state.error : lost;
  return {
    original: state.status === 'done' && !lost ? state.value : null,
    problem: error ? (error instanceof ServerError ? explain(error) : strings.problems.other) : null,
    retry: () => {
      setLost(null);
      ask();
    },
    fail: setLost,
  };
}
