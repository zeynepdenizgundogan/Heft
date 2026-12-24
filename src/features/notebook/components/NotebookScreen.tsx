import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { SentenceList, sentenceStrings } from '@/features/sentences';
import { WordList } from '@/features/words';
import { strings } from '@/shared/strings';
import { spacing, TOUCH_TARGET, useTheme } from '@/shared/theme';
import { AppText, Screen } from '@/shared/ui';

const SECTIONS = [
  { title: strings.words.title, List: WordList },
  { title: sentenceStrings.title, List: SentenceList },
];

/** Everything the user kept: words and sentences. */
export function NotebookScreen() {
  const theme = useTheme();
  const [chosen, setChosen] = useState(SECTIONS[0]!);
  return (
    <Screen title={strings.tabs.notebook}>
      <View role="tablist" style={styles.sections}>
        {SECTIONS.map((section) => {
          const selected = section === chosen;
          return (
            <Pressable
              key={section.title}
              role="tab"
              aria-selected={selected}
              onPress={() => setChosen(section)}
              style={[styles.section, selected && { borderBottomColor: theme.primary }]}>
              <AppText variant="button" color={selected ? 'primary' : 'textSecondary'}>
                {section.title}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      <chosen.List />
    </Screen>
  );
}

const styles = StyleSheet.create({
  sections: { flexDirection: 'row', paddingHorizontal: spacing.l, paddingBottom: spacing.m, gap: spacing.xl },
  section: {
    minHeight: TOUCH_TARGET,
    justifyContent: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
});
