import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { TOUCH_TARGET, useTheme, type Palette } from '../theme';

interface IconButtonProps {
  icon: ComponentProps<typeof Feather>['name'];
  /** Read aloud by VoiceOver, because an icon has no text. */
  label: string;
  onPress: () => void;
  color?: keyof Palette;
  disabled?: boolean;
}

export function IconButton({ icon, label, onPress, color = 'text', disabled = false }: IconButtonProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, (pressed || disabled) && styles.dimmed]}>
      <Feather name={icon} size={22} color={theme[color]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: TOUCH_TARGET,
    height: TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dimmed: { opacity: 0.4 },
});
