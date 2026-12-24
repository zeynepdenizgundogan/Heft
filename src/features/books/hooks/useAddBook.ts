import { useState } from 'react';

import { ServerError, useData } from '@/data';
import { useServerCall } from '@/features/account';

import { explain } from '../model/explain';
import { hasText } from '../model/hasText';
import { makeGlossary } from '../model/makeGlossary';
import { titleOf } from '../model/titleOf';
import { pickPdf } from '../pdf/pickPdf';
import { readPages } from '../pdf/readPages';
import { strings } from '../strings';

interface Draft {
  title: string;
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
  const sending = state.status === 'busy';
  const failure = picked.status === 'ready' && state.status === 'failed' ? state.error : null;
  const full = failure instanceof ServerError && failure.problem === 'full';

  const pick = async () => {
    const chosen = await pickPdf().catch(() => null);
    if (!chosen) return;
    setPicked({ status: 'reading' });
    try {
      const pages = await readPages(chosen.file);
      if (!hasText(pages)) return setPicked({ status: 'refused', reason: strings.noText });
      setPicked({ status: 'ready', draft: { title: titleOf(chosen.name), file: chosen.file, pages } });
    } catch {
      setPicked({ status: 'refused', reason: strings.unreadable });
    }
  };

  const add = ({ title, file, pages }: Draft) => {
    setPart(0);
    void run(async (session, { signal }) => {
      const contents = { file, glossary: makeGlossary(pages, await bookshelf.forms(session, signal)) };
      const now = Date.now();
      const id = `${now}-${Math.random().toString(36).slice(2, 10)}`;
      const book = { id, title: title.trim(), pages: pages.length, size: file.byteLength, addedAt: now, page: 0, pageAt: 0 };
      await bookshelf.upload(session, book, contents, { signal, onProgress: setPart });
      await books?.add(book, contents);
      setPicked({ status: 'none' });
      onAdded();
    });
  };

  return {
    picked,
    pick,
    /** Also stops a book that is on its way. */
    close: () => {
      cancel();
      setPicked({ status: 'none' });
    },
    rename: (draft: Draft, title: string) => setPicked({ status: 'ready', draft: { ...draft, title } }),
    add,
    progress: sending ? Math.round(part * 100) : null,
    full,
    problem: failure && !full ? explain(failure) : null,
  };
}
