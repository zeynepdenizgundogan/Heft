import { useRouter } from 'expo-router';
import { useState, type ComponentType } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import type { SavedSentence } from '@/data';
import { useReducedMotion } from '@/shared/lib/useReducedMotion';
import { strings as shared } from '@/shared/strings';
import { spacing, useTheme } from '@/shared/theme';
import { BottomSheet, EmptyState, Snackbar } from '@/shared/ui';

import { useSentences } from '../hooks/useSentences';
import { strings } from '../strings';
import { SavedSentenceRow } from './SavedSentenceRow';
import { SentenceSheet } from './SentenceSheet';

interface SentenceListProps {
  /** What else to say about an open sentence. */
  About: ComponentType<{ text: string }>;
}

/** The sentences of the notebook. */
export function SentenceList({ About }: SentenceListProps) {
  const theme = useTheme();
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const { sentences, remove, deleted, undo, dismiss } = useSentences();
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
          renderItem={({ item }) => <SavedSentenceRow sentence={item} onOpen={setOpen} onDelete={remove} />}
        />
      )}
      {open && (
        <BottomSheet onClose={() => setOpen(null)} animated={!reducedMotion}>
          <SentenceSheet sentence={open} old={open} />
          <About text={open.text} />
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
