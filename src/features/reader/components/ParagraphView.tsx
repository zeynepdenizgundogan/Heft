import { memo, useCallback } from 'react';
import { StyleSheet } from 'react-native';

import { fonts, READING_LINE_HEIGHT, spacing } from '@/shared/theme';
import { AppText } from '@/shared/ui';

import type { Paragraph } from '../model';
import { WordToken } from './WordToken';

interface ParagraphViewProps {
  paragraph: Paragraph;
  index: number;
  fontSize: number;
  /** Null unless the tapped word is in this paragraph, so other paragraphs do not re-render. */
  selectedToken: number | null;
  onSelect: (paragraph: number, token: number) => void;
}

export const ParagraphView = memo(function ParagraphView({
  paragraph,
  index,
  fontSize,
  selectedToken,
  onSelect,
}: ParagraphViewProps) {
  const selectToken = useCallback((token: number) => onSelect(index, token), [index, onSelect]);
  return (
    <AppText
      accessibilityLanguage="de"
      style={[styles.paragraph, { fontSize, lineHeight: fontSize * READING_LINE_HEIGHT }]}>
      {paragraph.map((token, position) =>
        token.isWord ? (
          <WordToken
            key={position}
            text={token.text}
            index={position}
            selected={position === selectedToken}
            onPress={selectToken}
          />
        ) : (
          token.text
        ),
      )}
    </AppText>
  );
});

const styles = StyleSheet.create({
  paragraph: { fontFamily: fonts.reading, marginBottom: spacing.xl },
});
