import { useCallback, useEffect, useState } from 'react';

import { useData, type BookContents, type ListedBook } from '@/data';
import { useAsyncError } from '@/shared/lib/useAsyncError';

type Opened =
  | { status: 'loading' }
  | { status: 'missing' }
  /** Only Heft's server has its pages. */
  | { status: 'away'; book: ListedBook }
  | { status: 'open'; book: ListedBook; contents: BookContents };

/** Opens a book of the user's library. */
export function useOpenBook(bookId: string) {
  const { books } = useData();
  const [opened, setOpened] = useState<Opened>({ status: 'loading' });
  const fail = useAsyncError();
  const load = useCallback(() => {
    const open = async (): Promise<Opened> => {
      const book = (await books?.list())?.find(({ id }) => id === bookId);
      const contents = await books?.open(bookId);
      if (!book) return { status: 'missing' };
      return contents ? { status: 'open', book, contents } : { status: 'away', book };
    };
    open().then(setOpened).catch(fail);
  }, [books, bookId, fail]);
  useEffect(load, [load]);
  return { opened, reload: load };
}
