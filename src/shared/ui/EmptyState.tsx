import { StyleSheet, View } from 'react-native';

import { spacing } from '../theme';
import { AppText } from './AppText';
import { Button } from './Button';

interface EmptyStateProps {
  title: string;
  hint: string;
  action?: { label: string; onPress: () => void };
}

/** Says what is missing and what to do next. */
export function EmptyState({ title, hint, action }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <AppText variant="heading">{title}</AppText>
      <AppText color="textSecondary">{hint}</AppText>
      {action && (
        <View style={styles.action}>
          <Button label={action.label} onPress={action.onPress} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingVertical: spacing.xl, gap: spacing.s, alignItems: 'flex-start' },
  action: { marginTop: spacing.s },
});
