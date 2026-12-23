import { useRouter, type Href } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { strings } from '../strings';
import { MAX_CONTENT_WIDTH, spacing, useTheme } from '../theme';
import { AppText } from './AppText';
import { IconButton } from './IconButton';

interface ScreenProps {
  title: string;
  /** Adds a Back button. It leads here when there is no previous screen, as after a reload. */
  backTo?: Href;
}

/** A page with a title: background, safe area and width. */
export function Screen({ title, backTo, children }: PropsWithChildren<ScreenProps>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <View style={styles.content}>
        {backTo && <BackButton to={backTo} />}
        <AppText variant="title" accessibilityRole="header" numberOfLines={2} style={styles.title}>
          {title}
        </AppText>
        {children}
      </View>
    </View>
  );
}

function BackButton({ to }: { to: Href }) {
  const router = useRouter();
  return (
    <View style={styles.back}>
      <IconButton
        icon="chevron-left"
        label={strings.common.back}
        onPress={() => (router.canGoBack() ? router.back() : router.replace(to))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flex: 1, width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' },
  back: { paddingHorizontal: spacing.xs, marginBottom: -spacing.m },
  title: { paddingHorizontal: spacing.l, paddingTop: spacing.l, paddingBottom: spacing.m },
});
