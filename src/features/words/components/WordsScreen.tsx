import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import type { SavedWord } from '@/data';
import { useReducedMotion } from '@/shared/lib/useReducedMotion';
import { strings } from '@/shared/strings';
import { RULED_LINE, spacing, useTheme } from '@/shared/theme';
import { AppText, BottomSheet, EmptyState, Screen, Snackbar } from '@/shared/ui';

import { useNotebook } from '../hooks/useNotebook';
import { NotebookPage } from './NotebookPage';
import { SavedWordSheet } from './SavedWordSheet';
import { WordRow } from './WordRow';

const BLANK_LINES = [1, 2, 3, 4];

export function WordsScreen() {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const [open, setOpen] = useState<SavedWord | null>(null);
  const { words, remove, deleted, undo, dismiss } = useNotebook();
  return (
    <Screen title={strings.tabs.words}>
      {words?.length === 0 && (
        <View style={styles.empty}>
          <EmptyState
            title={strings.words.empty}
            hint={strings.words.emptyHint}
            action={{ label: strings.words.readText, onPress: () => router.navigate('/library') }}
          />
        </View>
      )}
      {words !== null && words.length > 0 && (
        <>
          <ColumnHeadings />
          <NotebookPage>
            <FlatList
              data={words}
              keyExtractor={(word) => word.id}
              renderItem={({ item }) => <WordRow word={item} onOpen={setOpen} onDelete={remove} />}
              ListFooterComponent={BlankLines}
            />
          </NotebookPage>
        </>
      )}
      {open && (
        <BottomSheet onClose={() => setOpen(null)} animated={!reducedMotion}>
          <SavedWordSheet word={open} />
        </BottomSheet>
      )}
      {deleted && (
        <Snackbar
          message={strings.words.deleted(deleted.word)}
          action={{ label: strings.words.undo, onPress: undo }}
          onDismiss={dismiss}
        />
      )}
    </Screen>
  );
}

function ColumnHeadings() {
  return (
    <View style={styles.headings}>
      <AppText variant="caption" color="textSecondary" style={styles.german}>
        {strings.words.german}
      </AppText>
      <AppText variant="caption" color="textSecondary" style={styles.meaning}>
        {strings.words.meaning}
      </AppText>
    </View>
  );
}

function BlankLines() {
  const theme = useTheme();
  return BLANK_LINES.map((line) => (
    <View key={line} style={[styles.blankLine, { borderBottomColor: theme.rule }]} />
  ));
}

const styles = StyleSheet.create({
  empty: { flex: 1, paddingHorizontal: spacing.l },
  headings: { flexDirection: 'row', paddingBottom: spacing.s },
  german: { width: '50%', paddingLeft: spacing.l },
  meaning: { width: '50%', paddingLeft: spacing.m },
  blankLine: { height: RULED_LINE, borderBottomWidth: 1 },
});
