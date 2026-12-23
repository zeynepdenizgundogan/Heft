import Feather from '@expo/vector-icons/Feather';
import { Pressable, StyleSheet, View } from 'react-native';

import { spacing, TOUCH_TARGET, useTheme } from '../theme';
import { AppText } from './AppText';

interface CheckboxProps {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function Checkbox({ label, hint, checked, onChange }: CheckboxProps) {
  const theme = useTheme();
  return (
    <Pressable
      role="checkbox"
      aria-checked={checked}
      aria-label={`${label}. ${hint}`}
      onPress={() => onChange(!checked)}
      style={styles.row}>
      <View
        style={[
          styles.box,
          { borderColor: theme.primary },
          checked && { backgroundColor: theme.primary },
        ]}>
        {checked && <Feather name="check" size={18} color={theme.onPrimary} />}
      </View>
      <View style={styles.text}>
        <AppText>{label}</AppText>
        <AppText variant="caption" color="textSecondary">
          {hint}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.m, minHeight: TOUCH_TARGET },
  box: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1 },
});
