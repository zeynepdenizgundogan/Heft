import { memo, useCallback, useMemo } from 'react';
import { StyleSheet, Text } from 'react-native';

import { colorOf, isMarking, markablePart, type PartMark } from '@/features/sentences';
import { fonts, READING_LINE_HEIGHT, useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui';

import { startsOf, type Paragraph } from '../model';
import { WordToken } from './WordToken';

interface ParagraphViewProps {
  paragraph: Paragraph;
  index: number;
  fontSize: number;
  /** Null unless the tapped word is in this paragraph, so other paragraphs do not re-render. */
  selectedToken: number | null;
  marks?: PartMark[];
  onSelect: (paragraph: number, token: number) => void;
}

export const ParagraphView = memo(function ParagraphView({
  paragraph,
  index,
  fontSize,
  selectedToken,
  marks,
  onSelect,
}: ParagraphViewProps) {
  const theme = useTheme();
  const starts = useMemo(() => startsOf(paragraph), [paragraph]);
  const selectToken = useCallback(
    (token: number) => {
      if (!isMarking()) onSelect(index, token);
    },
    [index, onSelect],
  );
  return (
    <AppText
      {...markablePart(index)}
      accessibilityLanguage="de"
      style={[styles.paragraph, { fontSize, lineHeight: fontSize * READING_LINE_HEIGHT }]}>
      {paragraph.map((token, position) => {
        const start = starts[position]!;
        const color = colorOf(marks, start, start + token.text.length);
        return token.isWord ? (
          <WordToken
            key={position}
            text={token.text}
            index={position}
            selected={position === selectedToken}
            color={color}
            onPress={selectToken}
          />
        ) : color ? (
          <Text key={position} style={{ backgroundColor: theme[color] }}>
            {token.text}
          </Text>
        ) : (
          token.text
        );
      })}
    </AppText>
  );
});

const styles = StyleSheet.create({
  paragraph: { fontFamily: fonts.reading },
});
