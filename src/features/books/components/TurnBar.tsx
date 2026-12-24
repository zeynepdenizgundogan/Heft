import { StyleSheet, View } from 'react-native';

import { spacing, TOUCH_TARGET } from '@/shared/theme';
import { AppText, IconButton } from '@/shared/ui';

import { strings } from '../strings';

interface TurnBarProps {
  /** From 0. */
  page: number;
  pages: number;
  /** Without it there are no buttons. */
  onStep?: (direction: 1 | -1) => void;
  canStep?: (direction: 1 | -1) => boolean;
}

/** Where the user is in a book, between the buttons to turn the page. */
export function TurnBar({ page, pages, onStep, canStep = () => true }: TurnBarProps) {
  return (
    <View style={styles.bar}>
      {onStep && (
        <IconButton
          icon="chevron-left"
          label={strings.previous}
          disabled={!canStep(-1)}
          onPress={() => onStep(-1)}
        />
      )}
      <AppText
        variant="caption"
        color="textSecondary"
        style={styles.place}
        accessibilityLabel={strings.spokenPlace(page + 1, pages)}>
        {strings.place(page + 1, pages)}
      </AppText>
      {onStep && (
        <IconButton icon="chevron-right" label={strings.next} disabled={!canStep(1)} onPress={() => onStep(1)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', minHeight: TOUCH_TARGET, paddingHorizontal: spacing.xs },
  place: { flex: 1, textAlign: 'center' },
});
