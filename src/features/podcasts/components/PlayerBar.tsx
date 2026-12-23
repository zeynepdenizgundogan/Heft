import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { strings } from '@/shared/strings';
import { spacing, useTheme } from '@/shared/theme';
import { AppText, Button } from '@/shared/ui';

import type { usePlayback } from '../hooks/usePlayback';
import { formatTime } from '../model/format';

const BACK_SECONDS = 10;

interface PlayerBarProps {
  playback: ReturnType<typeof usePlayback>;
  /** Shown while the page does not follow the sound. */
  onBackToCurrent: (() => void) | null;
}

export function PlayerBar({ playback, onBackToCurrent }: PlayerBarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { playing, time, duration, failed } = playback;
  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: theme.surface,
          borderTopColor: theme.rule,
          paddingBottom: spacing.s + insets.bottom,
        },
      ]}>
      {failed && (
        <AppText color="error" accessibilityLiveRegion="assertive">
          {strings.listen.playFailed}
        </AppText>
      )}
      {onBackToCurrent && (
        <Button kind="quiet" label={strings.listen.backToCurrent} onPress={onBackToCurrent} />
      )}
      <View style={styles.controls}>
        <Button
          kind="quiet"
          label={strings.listen.back}
          spokenLabel={strings.listen.backSpoken}
          onPress={() => playback.back(BACK_SECONDS)}
        />
        <View style={styles.play}>
          <Button
            label={playing ? strings.listen.pause : strings.listen.play}
            onPress={playing ? playback.pause : playback.play}
          />
        </View>
        <AppText variant="caption" color="textSecondary" style={styles.time}>
          {`${formatTime(time)} / ${formatTime(duration)}`}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { borderTopWidth: 1, paddingHorizontal: spacing.l, paddingTop: spacing.s, gap: spacing.s },
  controls: { flexDirection: 'row', alignItems: 'center', gap: spacing.m },
  play: { flex: 1 },
  time: { minWidth: 92, textAlign: 'right', fontVariant: ['tabular-nums'] },
});
