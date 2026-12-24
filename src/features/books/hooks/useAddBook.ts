import { useEffect, useRef, useState } from 'react';

import { ServerError, useData, type Book } from '@/data';
import { useServerCall } from '@/features/account';

import { createBook } from '../model/createBook';
import { explain } from '../model/explain';
import { hasText } from '../model/hasText';
import { makeGlossary, textsOf } from '../model/makeGlossary';
import { titleOf } from '../model/titleOf';
import { pickPdf } from '../pdf/pickPdf';
import { readBook, type ReadProgress, type Reading } from '../pdf/readBook';
import { strings } from '../strings';

interface Draft {
  /** The same one at every try, so that no try adds it twice. */
  book: Book;
  file: ArrayBuffer;
  reading: Reading;
}

type Picked =
  | { status: 'none' }
  | { status: 'reading'; progress: ReadProgress | null }
  /** The book can't be used, and why. */
  | { status: 'refused'; reason: string }
  | { status: 'ready'; draft: Draft };

/** Picks a PDF, reads it, and sends it to Heft's server. */
export function useAddBook(onAdded: () => void) {
  const { books, bookshelf } = useData();
  const { state, run, cancel } = useServerCall<void>();
  const [picked, setPicked] = useState<Picked>({ status: 'none' });
  const [part, setPart] = useState(0);
  /** Stops reading a book that was closed. */
  const picking = useRef<AbortController | null>(null);
  useEffect(() => () => picking.current?.abort(), []);
  const sending = state.status === 'busy';
  const failure = picked.status === 'ready' && state.status === 'failed' ? state.error : null;
  const full = failure instanceof ServerError && failure.problem === 'full';

  const pick = async () => {
    picking.current?.abort();
    const { signal } = (picking.current = new AbortController());
    const show = (next: Picked) => {
      if (!signal.aborted) setPicked(next);
    };
    try {
      const chosen = await pickPdf();
      if (!chosen) return;
      show({ status: 'reading', progress: null });
      const onProgress = (progress: ReadProgress) => show({ status: 'reading', progress });
      const reading = await readBook(chosen.file, { signal, onProgress });
      if (!hasText(textsOf(reading.parts), reading.pages)) return show({ status: 'refused', reason: strings.noText });
      const book = createBook(titleOf(chosen.name), reading.pages, Date.now());
      show({ status: 'ready', draft: { book, file: chosen.file, reading } });
    } catch (error) {
      show({ status: 'refused', reason: error instanceof ServerError ? explain(error) : strings.unreadable });
    }
  };

  const add = ({ book, file, reading: { parts, pictures } }: Draft) => {
    setPart(0);
    void run(async (session, { signal }) => {
      const glossary = makeGlossary(textsOf(parts), await bookshelf.forms(session, signal));
      const contents = { parts, pictures, glossary };
      const named = { ...book, title: book.title.trim() };
      const added = await bookshelf.upload(session, named, { ...contents, file }, { signal, onProgress: setPart });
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
      picking.current?.abort();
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
