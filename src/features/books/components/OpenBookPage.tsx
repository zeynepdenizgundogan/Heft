import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import type { BookContents, ListedBook } from '@/data';
import { ReaderHeader, WordSheet } from '@/features/reader';
import { useReducedMotion } from '@/shared/lib/useReducedMotion';
import { spacing } from '@/shared/theme';
import { AppText, BottomSheet } from '@/shared/ui';

import { usePlace } from '../hooks/usePlace';
import type { TappedWord } from '../model/tappedWord';
import { stepZoom } from '../model/zoom';
import { strings } from '../strings';
import { BookPages } from './BookPages';

interface OpenBookPageProps {
  book: ListedBook;
  contents: BookContents;
  onBack: () => void;
  deleteButton: ReactNode;
}

/** The pages of a book as they were printed. Tapping a word works as in a text. */
export function OpenBookPage({ book, contents, onBack, deleteButton }: OpenBookPageProps) {
  const reducedMotion = useReducedMotion();
  const { start, page, turn } = usePlace(book);
  const [zoom, setZoom] = useState(1);
  const [selected, setSelected] = useState<TappedWord | null>(null);
  return (
    <>
      <ReaderHeader
        onBack={onBack}
        canStep={(direction) => stepZoom(zoom, direction) !== null}
        onChangeFontSize={(direction) => setZoom(stepZoom(zoom, direction) ?? zoom)}>
        {deleteButton}
      </ReaderHeader>
      <BookPages
        // A new one, so that it opens where the user stopped on another device.
        key={start.at}
        title={book.title}
        contents={contents}
        firstPage={start.page}
        zoom={zoom}
        onZoom={setZoom}
        onTurn={turn}
        selected={selected}
        onSelect={setSelected}
      />
      <View style={styles.place}>
        <AppText
          variant="caption"
          color="textSecondary"
          accessibilityLabel={strings.spokenPlace(page + 1, book.pages)}>
          {strings.place(page + 1, book.pages)}
        </AppText>
      </View>
      {selected && (
        <BottomSheet onClose={() => setSelected(null)} animated={!reducedMotion}>
          <WordSheet
            textId={book.id}
            glossary={contents.glossary}
            part={selected.page}
            paragraph={selected.tokens}
            tokenIndex={selected.token}
            canColor={false}
          />
        </BottomSheet>
      )}
    </>
  );
}

const styles = StyleSheet.create({ place: { alignItems: 'center', padding: spacing.xs } });
