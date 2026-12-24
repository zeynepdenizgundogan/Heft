import { memo } from 'react';
import { Text } from 'react-native';

import type { MarkColor } from '@/data';
import { useTheme } from '@/shared/theme';

interface WordTokenProps {
  text: string;
  index: number;
  selected: boolean;
  color?: MarkColor;
  onPress: (index: number) => void;
}

export const WordToken = memo(function WordToken({
  text,
  index,
  selected,
  color,
  onPress,
}: WordTokenProps) {
  const theme = useTheme();
  return (
    <Text
      // VoiceOver reaches words inside a paragraph as links.
      accessibilityRole="link"
      suppressHighlighting
      onPress={() => onPress(index)}
      style={(selected || color) && { backgroundColor: selected ? theme.highlight : theme[color!] }}>
      {text}
    </Text>
  );
});
