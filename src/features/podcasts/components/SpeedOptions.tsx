import Feather from '@expo/vector-icons/Feather';
import { Pressable, StyleSheet, View } from 'react-native';

import { strings } from '@/shared/strings';
import { radius, spacing, TOUCH_TARGET, useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui';

import { formatSpeed } from '../model/format';

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5];

interface SpeedOptionsProps {
  speed: number;
  onPick: (speed: number) => void;
}

export function SpeedOptions({ speed, onPick }: SpeedOptionsProps) {
  const theme = useTheme();
  return (
    <View role="radiogroup" aria-label={strings.listen.speeds} style={styles.row}>
      {SPEEDS.map((option) => {
        const checked = option === speed;
        return (
          <Pressable
            key={option}
            role="radio"
            aria-checked={checked}
            aria-label={formatSpeed(option)}
            onPress={() => onPick(option)}
            style={[
              styles.option,
              { borderColor: theme.primary },
              checked && { backgroundColor: theme.primary },
            ]}>
            {checked && <Feather name="check" size={14} color={theme.onPrimary} />}
            <AppText variant="button" color={checked ? 'onPrimary' : 'primary'}>
              {formatSpeed(option)}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.xs },
  option: {
    flex: 1,
    minHeight: TOUCH_TARGET,
    borderWidth: 1.5,
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
