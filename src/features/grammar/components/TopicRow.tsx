import Feather from '@expo/vector-icons/Feather';
import { Pressable, StyleSheet, View } from 'react-native';

import { spacing, TOUCH_TARGET, useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui';

import type { Topic } from '../model/findGrammar';
import { strings } from '../strings';

interface TopicRowProps {
  topic: Topic;
  /** The words of the sentence that show it. */
  places: string[];
  isOpen: boolean;
  onPress: () => void;
}

export function TopicRow({ topic, places, isOpen, onPress }: TopicRowProps) {
  const theme = useTheme();
  const { title, why } = strings.topics[topic];
  const pairs = topic === 'pair' ? places.map((place) => strings.pairs[place.toLowerCase()]) : [];
  return (
    <View style={[styles.topic, { borderColor: theme.rule }]}>
      <Pressable
        accessibilityRole="button"
        aria-expanded={isOpen}
        onPress={onPress}
        style={styles.row}>
        <View style={styles.texts}>
          <AppText variant="button">{title}</AppText>
          <AppText variant="word" accessibilityLanguage="de">
            {places.join(', ')}
          </AppText>
        </View>
        <Feather name={isOpen ? 'chevron-up' : 'chevron-down'} size={20} color={theme.textSecondary} />
      </Pressable>
      {isOpen && (
        <AppText style={styles.why}>{[...pairs.map((pair) => `“${pair}”.`), why].join(' ')}</AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  topic: { borderTopWidth: 1 },
  row: { minHeight: TOUCH_TARGET, flexDirection: 'row', alignItems: 'center', gap: spacing.m, paddingVertical: spacing.s },
  texts: { flex: 1 },
  why: { paddingBottom: spacing.m },
});
