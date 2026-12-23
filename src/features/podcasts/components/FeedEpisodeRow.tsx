import Feather from '@expo/vector-icons/Feather';
import { Pressable, StyleSheet, View } from 'react-native';

import type { FeedEpisode } from '@/data';
import { strings } from '@/shared/strings';
import { RULED_LINE, spacing, useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui';

import { describeEpisode } from '../model/format';

interface FeedEpisodeRowProps {
  episode: FeedEpisode;
  onDevice: boolean;
  onPress: () => void;
}

export function FeedEpisodeRow({ episode, onDevice, onPress }: FeedEpisodeRowProps) {
  const theme = useTheme();
  const details = [describeEpisode(episode), onDevice && strings.podcasts.onDevice];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { borderBottomColor: theme.rule },
        pressed && styles.pressed,
      ]}>
      <View style={styles.text}>
        <AppText variant="word" accessibilityLanguage="de">
          {episode.title}
        </AppText>
        <AppText variant="caption" color="textSecondary">
          {details.filter(Boolean).join(' · ')}
        </AppText>
      </View>
      {onDevice && <Feather name="check" size={22} color={theme.primary} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.m,
    minHeight: RULED_LINE,
    paddingHorizontal: spacing.l,
    paddingVertical: spacing.m,
    borderBottomWidth: 1,
  },
  text: { flex: 1 },
  pressed: { opacity: 0.7 },
});
