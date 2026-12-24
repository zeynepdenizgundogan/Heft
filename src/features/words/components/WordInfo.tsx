import { StyleSheet, View } from 'react-native';

import type { WordDetails, WordSense } from '@/data';
import { strings } from '@/shared/strings';
import { spacing, useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui';

interface WordInfoProps {
  details: WordDetails;
  /** Whether the first meaning is the one of the sentence the word was tapped in. */
  here?: boolean;
}

/** What the dictionary says: meanings, what they need, and an easy sentence for each. */
export function WordInfo({ details, here = false }: WordInfoProps) {
  const theme = useTheme();
  return (
    <View style={styles.info}>
      <AppText variant="caption" color="textSecondary">
        {details.kind}
      </AppText>
      {details.usedWith && (
        <AppText style={[styles.mark, { backgroundColor: theme.highlight }]}>
          {strings.word.usedWith(details.usedWith)}
        </AppText>
      )}
      {details.senses.map((sense, index) => (
        <Sense key={sense.meaning} sense={sense} here={here && index === 0} />
      ))}
      <AppText variant="caption" color="textSecondary">
        {strings.word.credit}
      </AppText>
    </View>
  );
}

function Sense({ sense, here }: { sense: WordSense; here: boolean }) {
  const theme = useTheme();
  return (
    <View style={[styles.sense, { borderTopColor: theme.rule }]}>
      {here && (
        <AppText variant="caption" style={[styles.mark, { backgroundColor: theme.highlight }]}>
          {strings.word.usedHere}
        </AppText>
      )}
      <AppText variant="button">{sense.meaning}</AppText>
      {sense.grammar && (
        <AppText color="primary">
          {sense.grammar.map((rule) => strings.word.rules[rule] ?? rule).join(' · ')}
        </AppText>
      )}
      {sense.example && (
        <View style={styles.example}>
          <AppText variant="word" accessibilityLanguage="de">
            {sense.example.german}
          </AppText>
          <AppText color="textSecondary">{sense.example.english}</AppText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  info: { gap: spacing.m },
  sense: { gap: spacing.xs, paddingTop: spacing.m, borderTopWidth: 1 },
  example: { paddingTop: spacing.xs },
  mark: { alignSelf: 'flex-start', paddingHorizontal: spacing.xs },
});
