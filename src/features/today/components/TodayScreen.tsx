import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AccountButton } from '@/features/account';
import { EpisodeCard, useLastEpisode } from '@/features/podcasts';
import { SyncStatus } from '@/features/sync';
import { useSavedWords, WordRow } from '@/features/words';
import { strings } from '@/shared/strings';
import { spacing } from '@/shared/theme';
import { AppText, Button, EmptyState, Screen } from '@/shared/ui';

import { useNextText } from '../hooks/useNextText';
import { ContinueCard } from './ContinueCard';

const RECENT_WORDS = 5;

export function TodayScreen() {
  const router = useRouter();
  const next = useNextText();
  const episode = useLastEpisode();
  const words = useSavedWords(RECENT_WORDS);
  const loading = next === undefined || episode === undefined || words === null;
  const account = (
    <AccountButton>
      <SyncStatus />
    </AccountButton>
  );
  if (loading) return <Screen title={strings.tabs.today} action={account} />;
  return (
    <Screen title={strings.tabs.today} action={account}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.padded, styles.cards]}>
          {episode && <EpisodeCard episode={episode} heading={strings.today.continueListening} />}
          {next ? (
            <ContinueCard next={next} />
          ) : (
            <EmptyState
              title={strings.today.noTexts}
              hint={strings.today.noTextsHint}
              action={{
                label: strings.today.openLibrary,
                onPress: () => router.navigate('/library'),
              }}
            />
          )}
        </View>
        {words.length === 0 ? (
          <View style={styles.padded}>
            <EmptyState title={strings.today.noWords} hint={strings.today.noWordsHint} />
          </View>
        ) : (
          <View style={styles.recent}>
            <AppText variant="heading" accessibilityRole="header" style={styles.padded}>
              {strings.today.recentWords}
            </AppText>
            <View>
              {words.map((word) => (
                <WordRow key={word.id} word={word} />
              ))}
            </View>
            <View style={styles.padded}>
              <Button
                kind="quiet"
                label={strings.today.allWords}
                onPress={() => router.navigate('/notebook')}
              />
            </View>
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: spacing.xl, gap: spacing.xl },
  padded: { paddingHorizontal: spacing.l },
  cards: { gap: spacing.m },
  recent: { gap: spacing.m },
});
