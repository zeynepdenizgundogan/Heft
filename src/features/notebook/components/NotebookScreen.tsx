import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Grammar } from '@/features/grammar';
import { SentenceList, sentenceStrings } from '@/features/sentences';
import { WordList } from '@/features/words';
import { strings } from '@/shared/strings';
import { spacing, TOUCH_TARGET, useTheme } from '@/shared/theme';
import { AppText, Screen } from '@/shared/ui';

const SentencesWithGrammar = () => <SentenceList About={Grammar} />;

const SECTIONS = [
  { name: 'words', title: strings.words.title, List: WordList },
  { name: 'sentences', title: sentenceStrings.title, List: SentencesWithGrammar },
];

/** Everything the user kept: words and sentences. The address says which, `/notebook?section=sentences`. */
export function NotebookScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { section: asked } = useLocalSearchParams<{ section?: string }>();
  const chosen = SECTIONS.find(({ name }) => name === asked) ?? SECTIONS[0];
  return (
    <Screen title={strings.tabs.notebook}>
      <View role="tablist" style={styles.sections}>
        {SECTIONS.map((section) => {
          const selected = section === chosen;
          return (
            <Pressable
              key={section.name}
              role="tab"
              aria-selected={selected}
              onPress={() => router.setParams({ section: section.name })}
              style={[styles.section, selected && { borderBottomColor: theme.primary }]}>
              <AppText variant="button" color={selected ? 'primary' : 'textSecondary'}>
                {section.title}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      {/* Both stay, so that Undo is still there after looking at the other one. */}
      {SECTIONS.map(({ name, List }) => (
        <View key={name} style={name === chosen?.name ? styles.list : styles.hidden}>
          <List />
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  sections: { flexDirection: 'row', paddingHorizontal: spacing.l, paddingBottom: spacing.m, gap: spacing.xl },
  list: { flex: 1 },
  hidden: { display: 'none' },
  section: {
    minHeight: TOUCH_TARGET,
    justifyContent: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
});
