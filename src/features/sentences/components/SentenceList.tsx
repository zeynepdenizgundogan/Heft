import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { useData, useDeletion, useStored, type SavedSentence } from '@/data';
import { useReducedMotion } from '@/shared/lib/useReducedMotion';
import { strings as shared } from '@/shared/strings';
import { spacing, useTheme } from '@/shared/theme';
import { BottomSheet, EmptyState, Snackbar } from '@/shared/ui';

import { strings } from '../strings';
import { SentenceRow } from './SentenceRow';
import { SentenceSheet } from './SentenceSheet';

/** The sentences of the notebook. */
export function SentenceList() {
  const theme = useTheme();
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const { sentences: repository } = useData();
  const sentences = useStored(repository.list);
  const { remove, deleted, undo, dismiss } = useDeletion(repository);
  const [open, setOpen] = useState<SavedSentence | null>(null);
  return (
    <>
      {sentences?.length === 0 && (
        <View style={styles.empty}>
          <EmptyState
            title={strings.empty}
            hint={strings.emptyHint}
            action={{ label: shared.words.readText, onPress: () => router.navigate('/library') }}
          />
        </View>
      )}
      {sentences && sentences.length > 0 && (
        <FlatList
          data={sentences}
          keyExtractor={({ id }) => id}
          style={[styles.page, { backgroundColor: theme.surface, borderColor: theme.rule }]}
          renderItem={({ item }) => <SentenceRow sentence={item} onOpen={setOpen} onDelete={remove} />}
        />
      )}
      {open && (
        <BottomSheet onClose={() => setOpen(null)} animated={!reducedMotion}>
          <SentenceSheet sentence={open} old={open} />
        </BottomSheet>
      )}
      {deleted && (
        <Snackbar
          message={strings.deleted}
          action={{ label: shared.words.undo, onPress: undo }}
          onDismiss={dismiss}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  empty: { flex: 1, paddingHorizontal: spacing.l },
  page: { flex: 1, borderTopWidth: 1 },
});
