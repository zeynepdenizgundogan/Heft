import type { PropsWithChildren } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { radius, spacing, useTheme } from '../theme';

/** A tappable surface. VoiceOver reads its texts as one button. */
export function Card({ onPress, children }: PropsWithChildren<{ onPress: () => void }>) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: theme.surface, borderColor: theme.rule },
        pressed && styles.pressed,
      ]}>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { padding: spacing.l, gap: spacing.xs, borderRadius: radius.card, borderWidth: 1 },
  pressed: { opacity: 0.7 },
});
