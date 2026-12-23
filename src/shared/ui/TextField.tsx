import type { ReactNode } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { radius, spacing, TOUCH_TARGET, typography, useTheme } from '../theme';
import { AppText } from './AppText';

interface TextFieldProps extends TextInputProps {
  label: string;
  /** Advice under the field. A problem takes its place. */
  hint?: string;
  problem?: string;
  /** A button at the end of the field. */
  accessory?: ReactNode;
}

export function TextField({ label, hint, problem, accessory, ...rest }: TextFieldProps) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      <AppText variant="caption" color="textSecondary">
        {label}
      </AppText>
      <View>
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={theme.textSecondary}
          style={[
            typography.field,
            styles.input,
            {
              color: theme.text,
              borderColor: problem ? theme.error : theme.textSecondary,
              backgroundColor: theme.background,
            },
            problem !== undefined && styles.wrong,
            accessory !== undefined && styles.shorter,
          ]}
          {...rest}
        />
        {accessory && <View style={styles.accessory}>{accessory}</View>}
      </View>
      {problem ? (
        <AppText variant="caption" color="error" accessibilityLiveRegion="assertive">
          {problem}
        </AppText>
      ) : (
        hint && (
          <AppText variant="caption" color="textSecondary">
            {hint}
          </AppText>
        )
      )}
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
  },
  wrong: { borderWidth: 2 },
  shorter: { paddingRight: TOUCH_TARGET },
  accessory: { position: 'absolute', right: 0, top: 0, bottom: 0, justifyContent: 'center' },
});
