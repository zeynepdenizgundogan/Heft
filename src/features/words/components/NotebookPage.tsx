import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/shared/theme';

/** Paper with the red line of a Vokabelheft down the middle. */
export function NotebookPage({ fill = false, children }: PropsWithChildren<{ fill?: boolean }>) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.page,
        fill && styles.fill,
        { backgroundColor: theme.surface, borderColor: theme.rule },
      ]}>
      {children}
      <View
        pointerEvents="none"
        style={[styles.centerLine, { backgroundColor: theme.centerLine }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { borderTopWidth: 1 },
  fill: { flex: 1 },
  centerLine: { position: 'absolute', left: '50%', top: 0, bottom: 0, width: 1.5 },
});
