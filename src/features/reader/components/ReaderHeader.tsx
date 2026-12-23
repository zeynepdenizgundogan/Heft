import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { strings } from '@/shared/strings';
import { spacing } from '@/shared/theme';
import { IconButton } from '@/shared/ui';

interface ReaderHeaderProps {
  onBack: () => void;
  canStep: (direction: 1 | -1) => boolean;
  onChangeFontSize: (direction: 1 | -1) => void;
}

/** Children are extra buttons at the end. */
export function ReaderHeader({
  onBack,
  canStep,
  onChangeFontSize,
  children,
}: PropsWithChildren<ReaderHeaderProps>) {
  return (
    <View style={styles.header}>
      <IconButton icon="chevron-left" label={strings.common.back} onPress={onBack} />
      <View style={styles.sizes}>
        <IconButton
          icon="zoom-out"
          label={strings.reader.smaller}
          disabled={!canStep(-1)}
          onPress={() => onChangeFontSize(-1)}
        />
        <IconButton
          icon="zoom-in"
          label={strings.reader.larger}
          disabled={!canStep(1)}
          onPress={() => onChangeFontSize(1)}
        />
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xs,
  },
  sizes: { flexDirection: 'row' },
});
