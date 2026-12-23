import { memo } from 'react';
import { Text } from 'react-native';

import { useTheme } from '@/shared/theme';

interface WordTokenProps {
  text: string;
  index: number;
  selected: boolean;
  onPress: (index: number) => void;
}

export const WordToken = memo(function WordToken({
  text,
  index,
  selected,
  onPress,
}: WordTokenProps) {
  const theme = useTheme();
  return (
    <Text
      // VoiceOver reaches words inside a paragraph as links.
      accessibilityRole="link"
      suppressHighlighting
      onPress={() => onPress(index)}
      style={selected && { backgroundColor: theme.highlight }}>
      {text}
    </Text>
  );
});
