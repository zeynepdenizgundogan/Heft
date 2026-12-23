import { StyleSheet, View } from 'react-native';

import { strings } from '@/shared/strings';
import { spacing } from '@/shared/theme';
import { IconButton } from '@/shared/ui';

interface ReaderHeaderProps {
  onBack: () => void;
  onChangeFontSize: (direction: 1 | -1) => void;
}

export function ReaderHeader({ onBack, onChangeFontSize }: ReaderHeaderProps) {
  return (
    <View style={styles.header}>
      <IconButton icon="chevron-left" label={strings.common.back} onPress={onBack} />
      <View style={styles.sizes}>
        <IconButton
          icon="zoom-out"
          label={strings.reader.smaller}
          onPress={() => onChangeFontSize(-1)}
        />
        <IconButton
          icon="zoom-in"
          label={strings.reader.larger}
          onPress={() => onChangeFontSize(1)}
        />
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
