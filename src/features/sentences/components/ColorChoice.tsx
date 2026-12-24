import Feather from '@expo/vector-icons/Feather';
import { Pressable, StyleSheet, View } from 'react-native';

import { MARK_COLORS, type MarkColor } from '@/data';
import { spacing, TOUCH_TARGET, useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui';

import { strings } from '../strings';

interface ColorChoiceProps<C> {
  options: readonly C[];
  /** Null is no color. */
  color: C;
  onPick: (color: C) => void;
}

export const WITH_NONE = [null, ...MARK_COLORS] as const;

const nameOf = (color: MarkColor | null) => (color ? strings.colors[color] : strings.noColor);

/** Its name is written above the chosen one, for whoever can't tell the colors apart. */
export function ColorChoice<C extends MarkColor | null>({ options, color, onPick }: ColorChoiceProps<C>) {
  const theme = useTheme();
  return (
    <View style={styles.choice}>
      <AppText variant="caption" color="textSecondary">
        {`${strings.color}: ${nameOf(color)}`}
      </AppText>
      <View role="radiogroup" aria-label={strings.color} style={styles.row}>
        {options.map((option) => (
          <Pressable
            key={option}
            role="radio"
            aria-checked={option === color}
            aria-label={nameOf(option)}
            onPress={() => onPick(option)}
            style={[
              styles.option,
              {
                backgroundColor: option ? theme[option] : theme.background,
                borderColor: option === color ? theme.primary : theme.rule,
              },
            ]}>
            {option === color && <Feather name="check" size={20} color={theme.text} />}
            {option === null && option !== color && <Feather name="slash" size={20} color={theme.textSecondary} />}
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  choice: { gap: spacing.xs },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s },
  option: {
    width: TOUCH_TARGET,
    height: TOUCH_TARGET,
    borderRadius: TOUCH_TARGET / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
