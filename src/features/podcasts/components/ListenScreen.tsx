import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useGoBack } from '@/shared/lib/useGoBack';
import { strings } from '@/shared/strings';
import { MAX_CONTENT_WIDTH, spacing, useTheme } from '@/shared/theme';
import { EmptyState } from '@/shared/ui';

import { useListening } from '../hooks/useListening';
import { BringTranscriptPage } from './BringTranscriptPage';
import { TranscriptPage } from './TranscriptPage';

/** Listening to an episode while its transcript follows. */
export function ListenScreen({ episodeId }: { episodeId: string }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { listening, paragraphs, reload } = useListening(episodeId);
  const goBack = useGoBack('/library');
  return (
    <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <View style={styles.content}>
        {listening.status === 'missing' && (
          <View style={styles.padded}>
            <EmptyState
              title={strings.listen.missing}
              hint={strings.listen.missingHint}
              action={{
                label: strings.today.openLibrary,
                onPress: () => router.replace('/library'),
              }}
            />
          </View>
        )}
        {listening.status === 'away' && (
          <BringTranscriptPage episode={listening.episode} onReady={reload} onBack={goBack} />
        )}
        {listening.status === 'open' && (
          <TranscriptPage
            episode={listening.episode}
            transcript={listening.transcript}
            file={listening.audio?.uri ?? null}
            paragraphs={paragraphs}
            onBack={goBack}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flex: 1, width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' },
  padded: { paddingHorizontal: spacing.l },
});
