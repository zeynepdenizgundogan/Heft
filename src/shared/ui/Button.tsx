import { Pressable, StyleSheet } from 'react-native';

import { radius, spacing, TOUCH_TARGET, useTheme } from '../theme';
import { AppText } from './AppText';

interface ButtonProps {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'quiet';
  disabled?: boolean;
}

export function Button({ label, onPress, kind = 'primary', disabled = false }: ButtonProps) {
  const theme = useTheme();
  const filled = kind === 'primary' && !disabled;
  const color = disabled ? 'textSecondary' : filled ? 'onPrimary' : 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: filled ? theme.primary : 'transparent',
          borderColor: disabled ? theme.rule : theme.primary,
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
