import { Text, type TextProps } from 'react-native';

import { typography, useTheme, type Palette } from '../theme';

interface AppTextProps extends TextProps {
  variant?: keyof typeof typography;
  color?: keyof Palette;
}

export function AppText({ variant = 'body', color = 'text', style, ...rest }: AppTextProps) {
  const theme = useTheme();
  return <Text style={[typography[variant], { color: theme[color] }, style]} {...rest} />;
}
