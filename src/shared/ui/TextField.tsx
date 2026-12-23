import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { fonts, radius, spacing, TOUCH_TARGET, useTheme } from '../theme';
import { AppText } from './AppText';

interface TextFieldProps extends TextInputProps {
  label: string;
}

export function TextField({ label, ...rest }: TextFieldProps) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      <AppText variant="caption" color="textSecondary">
        {label}
      </AppText>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={theme.textSecondary}
        style={[
          styles.input,
          { color: theme.text, borderColor: theme.textSecondary, backgroundColor: theme.background },
        ]}
        {...rest}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  input: {
    minHeight: TOUCH_TARGET,
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.s,
    borderRadius: radius.control,
    borderWidth: 1,
    fontFamily: fonts.interface,
    fontSize: 18,
  },
});
