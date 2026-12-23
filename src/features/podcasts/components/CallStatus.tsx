import { useRouter } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { HelperError, useData } from '@/data';
import { useAnnouncement } from '@/shared/lib/useAnnouncement';
import { useAsyncError } from '@/shared/lib/useAsyncError';
import { strings } from '@/shared/strings';
import { spacing, useTheme } from '@/shared/theme';
import { AppText, Button } from '@/shared/ui';

import type { CallState } from '../hooks/useHelperCall';
import { explain } from '../model/explain';

interface CallStatusProps {
  state: CallState<unknown>;
  onRetry: () => void;
  /** Hides the waiting line where the screen shows progress in its own way. */
  quiet?: boolean;
}

/** What the podcast helper is doing, or why it failed and what to do about it. */
export function CallStatus({ state, onRetry, quiet = false }: CallStatusProps) {
  const theme = useTheme();
  const router = useRouter();
  const { preferences } = useData();
  const fail = useAsyncError();
  const problem = state.status === 'failed' ? explain(state.error) : null;
  useAnnouncement(problem);

  if (state.status === 'busy' && (state.waking || !quiet)) {
    return (
      <View style={styles.row} accessibilityLiveRegion="polite">
        <ActivityIndicator color={theme.primary} />
        <AppText color="textSecondary" style={styles.text}>
          {state.waking ? strings.podcasts.waking : strings.podcasts.busy}
        </AppText>
      </View>
    );
  }
  if (state.status !== 'failed') return null;

  const badToken = state.error instanceof HelperError && state.error.problem === 'token';
  const forgetToken = () => {
    preferences
      .set('podcastHelper', null)
      .then(() => router.replace('/podcasts'))
      .catch(fail);
  };
  return (
    <View style={styles.problem}>
      <AppText color="error" accessibilityLiveRegion="assertive">
        {problem}
      </AppText>
      <Button
        kind="quiet"
        label={badToken ? strings.podcasts.enterToken : strings.error.retry}
        onPress={badToken ? forgetToken : onRetry}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.m, paddingVertical: spacing.s },
  text: { flex: 1 },
  problem: { gap: spacing.m, alignItems: 'flex-start', paddingVertical: spacing.s },
});
