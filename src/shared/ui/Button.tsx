import { Pressable, StyleSheet } from 'react-native';

import { radius, spacing, TOUCH_TARGET, useTheme } from '../theme';
import { AppText } from './AppText';

interface ButtonProps {
  label: string;
  /** Read aloud instead of a label that is too short to be clear. */
  spokenLabel?: string;
  onPress: () => void;
  /** `link` has no border, for the least important action on a page. */
  kind?: 'primary' | 'quiet' | 'link';
  disabled?: boolean;
}

export function Button({
  label,
  spokenLabel,
  onPress,
  kind = 'primary',
  disabled = false,
}: ButtonProps) {
  const theme = useTheme();
  const filled = kind === 'primary' && !disabled;
  const color = disabled ? 'textSecondary' : filled ? 'onPrimary' : 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spokenLabel}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: filled ? theme.primary : 'transparent',
          borderColor: kind === 'link' ? 'transparent' : disabled ? theme.rule : theme.primary,
        },
        pressed && styles.pressed,
      ]}>
      <AppText variant="button" color={color}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: TOUCH_TARGET,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.s,
    borderRadius: radius.control,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
});
