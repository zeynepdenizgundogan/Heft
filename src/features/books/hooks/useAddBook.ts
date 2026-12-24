import { useRef, useState } from 'react';

import { ServerError, useData, type Book } from '@/data';
import { useServerCall } from '@/features/account';

import { createBook } from '../model/createBook';
import { explain } from '../model/explain';
import { hasText } from '../model/hasText';
import { makeGlossary } from '../model/makeGlossary';
import { titleOf } from '../model/titleOf';
import { pickPdf } from '../pdf/pickPdf';
import { readPages } from '../pdf/readPages';
import { strings } from '../strings';

interface Draft {
  /** The same one at every try, so that no try adds it twice. */
  book: Book;
  file: ArrayBuffer;
  /** The text of each page. */
  pages: string[];
}

type Picked =
  | { status: 'none' }
  | { status: 'reading' }
  /** The book can't be used, and why. */
  | { status: 'refused'; reason: string }
  | { status: 'ready'; draft: Draft };

/** Picks a PDF, checks that its words can be read, and sends it to Heft's server. */
export function useAddBook(onAdded: () => void) {
  const { books, bookshelf } = useData();
  const { state, run, cancel } = useServerCall<void>();
  const [picked, setPicked] = useState<Picked>({ status: 'none' });
  const [part, setPart] = useState(0);
  /** Counts what was picked, so that a slow file does not come back after it was closed. */
  const latest = useRef(0);
  const sending = state.status === 'busy';
  const failure = picked.status === 'ready' && state.status === 'failed' ? state.error : null;
  const full = failure instanceof ServerError && failure.problem === 'full';

  const pick = async () => {
    const turn = ++latest.current;
    const show = (next: Picked) => {
      if (turn === latest.current) setPicked(next);
    };
    try {
      const chosen = await pickPdf();
      if (!chosen) return;
      show({ status: 'reading' });
      const pages = await readPages(chosen.file);
      if (!hasText(pages)) return show({ status: 'refused', reason: strings.noText });
      const book = createBook(titleOf(chosen.name), pages.length, Date.now());
      show({ status: 'ready', draft: { book, file: chosen.file, pages } });
    } catch {
      show({ status: 'refused', reason: strings.unreadable });
    }
  };

  const add = ({ book, file, pages }: Draft) => {
    setPart(0);
    void run(async (session, { signal }) => {
      const contents = { file, glossary: makeGlossary(pages, await bookshelf.forms(session, signal)) };
      const named = { ...book, title: book.title.trim() };
      const added = await bookshelf.upload(session, named, contents, { signal, onProgress: setPart });
      await books?.add(added, contents);
      if (signal?.aborted) return;
      setPicked({ status: 'none' });
      onAdded();
    });
  };

  return {
    picked,
    pick,
    /** Also stops a book that is on its way. */
    close: () => {
      latest.current++;
      cancel();
      setPicked({ status: 'none' });
    },
    rename: (draft: Draft, title: string) => setPicked({ status: 'ready', draft: { ...draft, book: { ...draft.book, title } } }),
    add,
    progress: sending ? Math.round(part * 100) : null,
    full,
    problem: failure && !full ? explain(failure) : null,
  };
}
