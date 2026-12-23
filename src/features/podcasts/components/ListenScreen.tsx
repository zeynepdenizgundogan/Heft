import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { strings } from '@/shared/strings';
import { MAX_CONTENT_WIDTH, spacing, useTheme } from '@/shared/theme';
import { EmptyState } from '@/shared/ui';

import { useListening } from '../hooks/useListening';
import { TranscriptPage } from './TranscriptPage';

/** Listening to an episode while its transcript follows. */
export function ListenScreen({ episodeId }: { episodeId: string }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { open, paragraphs, remove } = useListening(episodeId);
  // After a reload there is no previous screen to go back to.
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/library'));
  return (
    <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <View style={styles.content}>
        {open === null && (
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
        {open && (
          <TranscriptPage
            episode={open.episode}
            transcript={open.transcript}
            uri={open.audio.uri}
            paragraphs={paragraphs}
            onBack={goBack}
            onDelete={() => remove().then(goBack)}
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
