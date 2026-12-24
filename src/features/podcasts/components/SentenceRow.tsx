import Feather from '@expo/vector-icons/Feather';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { Sentence } from '@/data';
import { ParagraphView, type Paragraph } from '@/features/reader';
import type { PartMark } from '@/features/sentences';
import { strings } from '@/shared/strings';
import { spacing, TOUCH_TARGET, useTheme } from '@/shared/theme';

interface SentenceRowProps {
  sentence: Sentence;
  words: Paragraph;
  index: number;
  fontSize: number;
  current: boolean;
  /** Null unless the tapped word is in this sentence. */
  selectedToken: number | null;
  marks?: PartMark[];
  onPlayFrom: (seconds: number) => void;
  onSelect: (sentence: number, token: number) => void;
}

/** One line of the transcript. The current one has a bar, paper behind it and a speaker. */
export const SentenceRow = memo(function SentenceRow({
  sentence,
  words,
  index,
  fontSize,
  current,
  selectedToken,
  marks,
  onPlayFrom,
  onSelect,
}: SentenceRowProps) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.row,
        { borderBottomColor: theme.rule },
        current && { backgroundColor: theme.surface },
      ]}>
      <View style={[styles.bar, current && { backgroundColor: theme.primary }]} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          current ? strings.listen.current(sentence.text) : strings.listen.playFrom(sentence.text)
        }
        onPress={() => onPlayFrom(sentence.start)}
        style={({ pressed }) => [styles.play, pressed && styles.pressed]}>
        <Feather
          name={current ? 'volume-2' : 'play'}
          size={current ? 20 : 16}
          color={current ? theme.primary : theme.textSecondary}
        />
      </Pressable>
      <View style={styles.text}>
        <ParagraphView
          paragraph={words}
          index={index}
          fontSize={fontSize}
          selectedToken={selectedToken}
          marks={marks}
          onSelect={onSelect}
        />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', borderBottomWidth: 1, paddingRight: spacing.l },
  bar: { width: 4 },
  play: { width: TOUCH_TARGET, minHeight: TOUCH_TARGET, paddingTop: 14, alignItems: 'center' },
  pressed: { opacity: 0.4 },
  text: { flex: 1, paddingVertical: spacing.s },
});
