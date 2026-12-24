import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { SavedSentence } from '@/data';
import { RULED_LINE, spacing, useTheme } from '@/shared/theme';
import { AppText, IconButton } from '@/shared/ui';

import { strings } from '../strings';

interface SavedSentenceRowProps {
  sentence: SavedSentence;
  onOpen: (sentence: SavedSentence) => void;
  onDelete: (sentence: SavedSentence) => void;
}

/** What was kept, on a line of the notebook, with its color at the edge. */
export const SavedSentenceRow = memo(function SavedSentenceRow({ sentence, onOpen, onDelete }: SavedSentenceRowProps) {
  const theme = useTheme();
  const color = strings.colors[sentence.mark.color];
  return (
    <View style={[styles.row, { borderBottomColor: theme.rule }]}>
      <View style={[styles.strip, { backgroundColor: theme[sentence.mark.color] }]} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[sentence.text, sentence.notes, sentence.from, color].filter(Boolean).join('. ')}
        onPress={() => onOpen(sentence)}
        style={styles.text}>
        <AppText variant="word" accessibilityLanguage="de">
          {sentence.text}
        </AppText>
        {sentence.notes && <AppText>{sentence.notes}</AppText>}
        <AppText variant="caption" color="textSecondary">
          {sentence.from}
        </AppText>
      </Pressable>
      <IconButton
        icon="trash-2"
        label={strings.delete(sentence.text)}
        color="textSecondary"
        onPress={() => onDelete(sentence)}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: RULED_LINE, borderBottomWidth: 1 },
  strip: { width: 8, alignSelf: 'stretch' },
  text: { flex: 1, gap: spacing.xs, paddingVertical: spacing.m, paddingLeft: spacing.m },
});
