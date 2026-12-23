import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { strings } from '@/shared/strings';
import { spacing, useTheme } from '@/shared/theme';
import { AppText, Button } from '@/shared/ui';

import type { usePlayback } from '../hooks/usePlayback';
import { formatSpeed, formatTime } from '../model/format';
import { SpeedOptions } from './SpeedOptions';

const BACK_SECONDS = 10;

interface PlayerBarProps {
  playback: ReturnType<typeof usePlayback>;
  /** Shown while the page does not follow the sound. */
  onBackToCurrent: (() => void) | null;
}

export function PlayerBar({ playback, onBackToCurrent }: PlayerBarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { playing, time, duration, failed, speed } = playback;
  const [choosing, setChoosing] = useState(false);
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
      {choosing && (
        <SpeedOptions
          speed={speed}
          onPick={(next) => {
            playback.changeSpeed(next);
            setChoosing(false);
          }}
        />
      )}
      <AppText variant="caption" color="textSecondary" style={styles.time}>
        {`${formatTime(time)} / ${formatTime(duration)}`}
      </AppText>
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
        <Button
          kind="quiet"
          label={formatSpeed(speed)}
          spokenLabel={strings.listen.speed(formatSpeed(speed))}
          onPress={() => setChoosing(!choosing)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { borderTopWidth: 1, paddingHorizontal: spacing.l, paddingTop: spacing.s, gap: spacing.s },
  controls: { flexDirection: 'row', alignItems: 'center', gap: spacing.m },
  play: { flex: 1 },
  time: { textAlign: 'center', fontVariant: ['tabular-nums'] },
});
