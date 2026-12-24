import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { SavedWord } from '@/data';
import { splitArticle } from '@/shared/lib/article';
import { strings } from '@/shared/strings';
import { RULED_LINE, spacing, useTheme } from '@/shared/theme';
import { AppText, IconButton } from '@/shared/ui';

import { GermanWord } from './GermanWord';

interface WordRowProps {
  word: SavedWord;
  onOpen?: (word: SavedWord) => void;
  onDelete?: (word: SavedWord) => void;
}

/** One line of the notebook: German on the left, meaning on the right. */
export const WordRow = memo(function WordRow({ word, onOpen, onDelete }: WordRowProps) {
  const theme = useTheme();
  const { article } = splitArticle(word.word);
  const open = onOpen && (() => onOpen(word));
  return (
    <View style={[styles.row, { borderBottomColor: theme.rule }]}>
      <View
        style={[styles.strip, { backgroundColor: article ? theme[article] : 'transparent' }]}
      />
      {open ? (
        <Pressable accessibilityRole="button" onPress={open} style={styles.german}>
          <GermanWord word={word.word} />
        </Pressable>
      ) : (
        <View style={styles.german}>
          <GermanWord word={word.word} />
        </View>
      )}
      <View style={styles.right}>
        <AppText style={styles.meaning} onPress={open} accessibilityRole="text">
          {word.meaning || strings.words.noMeaning}
        </AppText>
        {onDelete && (
          <IconButton
            icon="trash-2"
            label={strings.words.delete(word.word)}
            color="textSecondary"
            onPress={() => onDelete(word)}
          />
        )}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', minHeight: RULED_LINE, borderBottomWidth: 1 },
  strip: { position: 'absolute', left: 0, top: 6, bottom: 6, width: 4, borderRadius: 2 },
  german: {
    width: '50%',
    paddingLeft: spacing.l,
    paddingRight: spacing.m,
    paddingVertical: spacing.m,
    justifyContent: 'center',
  },
  right: { width: '50%', flexDirection: 'row', alignItems: 'center', paddingLeft: spacing.m },
  meaning: { flex: 1, paddingVertical: spacing.m },
});
