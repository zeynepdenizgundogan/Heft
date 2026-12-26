import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';

import type { BookContents, ListedBook } from '@/data';
import { ReaderHeader, useFontSize, WordSheet } from '@/features/reader';
import { MarkingArea, useMarks } from '@/features/sentences';
import { useReducedMotion } from '@/shared/lib/useReducedMotion';
import { BottomSheet, IconButton } from '@/shared/ui';

import { useBookView } from '../hooks/useBookView';
import { usePlace } from '../hooks/usePlace';
import type { TappedWord } from '../model/tappedWord';
import { textOf } from '../model/textOf';
import type { TextPlace } from '../model/textPlace';
import { strings } from '../strings';
import { BookText, type BookTextHandle } from './BookText';
import { OriginalPage } from './OriginalPage';
import { TurnBar } from './TurnBar';

interface OpenBookPageProps {
  book: ListedBook;
  contents: BookContents;
  onBack: () => void;
  deleteButton: ReactNode;
}

/** The text and pictures of a book. Tapping a word works as in the reader. */
export function OpenBookPage(props: OpenBookPageProps) {
  const busyRef = useRef(false);
  const { start, page, turn } = usePlace(props.book, busyRef);
  // A new one, so that it opens where the user stopped on another device.
  return <BookReader key={start.at} {...props} firstPage={start.page} page={page} onTurn={turn} busyRef={busyRef} />;
}

interface BookReaderProps extends OpenBookPageProps {
  firstPage: number;
  page: number;
  onTurn: (page: number) => void;
  /** Whether a word is open or text is being marked. */
  busyRef: RefObject<boolean>;
}

function BookReader(props: BookReaderProps) {
  const { book, contents, onBack, deleteButton, firstPage, page, onTurn, busyRef } = props;
  const reducedMotion = useReducedMotion();
  const { fontSize, changeFontSize, canStep } = useFontSize();
  const { view, change } = useBookView();
  const [selected, setSelected] = useState<TappedWord | null>(null);
  const [marking, setMarking] = useState(false);
  const [showsOriginal, setShowsOriginal] = useState(false);
  const text = useRef<BookTextHandle>(null);
  const hereRef = useRef<TextPlace | null>(null);
  useEffect(() => {
    busyRef.current = marking || selected !== null;
  }, [busyRef, marking, selected]);
  const byPage = view === 'pages';
  const marks = useMarks(book.id);
  // A sentence goes on in the next line of a printed page.
  const parts = useMemo(() => contents.parts.map((part) => textOf(part).replaceAll('\n', ' ')), [contents]);

  if (showsOriginal) return <OriginalPage book={book} firstPage={page} onClose={() => setShowsOriginal(false)} />;
  return (
    <>
      <ReaderHeader onBack={onBack} canStep={canStep} onChangeFontSize={changeFontSize}>
        <IconButton
          icon={byPage ? 'align-justify' : 'book-open'}
          label={byPage ? strings.scroll : strings.pageByPage}
          onPress={() => change(byPage ? 'scroll' : 'pages')}
        />
        <IconButton icon="image" label={strings.original} onPress={() => setShowsOriginal(true)} />
        {deleteButton}
      </ReaderHeader>
      {fontSize !== null && view !== null && (
        <MarkingArea
          textId={book.id}
          from={book.title}
          parts={parts}
          onMarking={setMarking}
          footer={
            <TurnBar
              page={page}
              pages={book.pages}
              onStep={byPage ? (direction) => text.current?.step(direction) : undefined}
            />
          }>
          <BookText
            ref={text}
            title={book.title}
            contents={contents}
            view={view}
            fontSize={fontSize}
            firstPage={firstPage}
            hereRef={hereRef}
            onTurn={onTurn}
            selected={selected}
            marks={marks}
            onSelect={setSelected}
          />
        </MarkingArea>
      )}
      {selected && (
        <BottomSheet onClose={() => setSelected(null)} animated={!reducedMotion}>
          <WordSheet
            textId={book.id}
            glossary={contents.glossary}
            part={selected.part}
            paragraph={selected.tokens}
            tokenIndex={selected.token}
          />
        </BottomSheet>
      )}
    </>
  );
}
