import { useEffect } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View } from 'react-native';

import { strings } from '../strings';
import { radius, spacing, TOUCH_TARGET, useTheme } from '../theme';
import { AppText } from './AppText';
import { Button } from './Button';
import { IconButton } from './IconButton';

interface SnackbarProps {
  message: string;
  onDismiss: () => void;
  action?: { label: string; onPress: () => void };
}

/**
 * A short message at the bottom of a screen. It stays until it is dismissed or
 * replaced, so nobody has to hurry to reach "Undo".
 */
export function Snackbar({ message, onDismiss, action }: SnackbarProps) {
  const theme = useTheme();
  useEffect(() => {
    // iOS has no live regions, so VoiceOver needs to be told.
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(message);
  }, [message]);
  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.bar, { backgroundColor: theme.surface, borderColor: theme.rule }]}>
      <AppText style={styles.message}>{message}</AppText>
      {action && <Button kind="quiet" label={action.label} onPress={action.onPress} />}
      <IconButton
        icon="x"
        label={strings.common.dismiss}
        onPress={onDismiss}
        color="textSecondary"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.s,
    margin: spacing.m,
    paddingLeft: spacing.l,
    paddingRight: spacing.xs,
    paddingVertical: spacing.s,
    minHeight: TOUCH_TARGET,
    borderRadius: radius.card,
    borderWidth: 1,
  },
  message: { flex: 1 },
});
