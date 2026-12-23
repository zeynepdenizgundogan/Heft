import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { useData, type Podcast } from '@/data';
import { strings } from '@/shared/strings';
import { spacing } from '@/shared/theme';
import { AppText, Button, Card, EmptyState, Screen, TextField } from '@/shared/ui';

import { useHelperAccess } from '../hooks/useHelperAccess';
import { useHelperCall } from '../hooks/useHelperCall';
import { CallStatus } from './CallStatus';
import { ConnectHelper } from './ConnectHelper';

export function FindPodcastScreen() {
  const { access, connect, connecting, error } = useHelperAccess();
  return (
    <Screen title={strings.library.findPodcast} backTo="/library">
      {access === null && (
        <ConnectHelper onConnect={connect} connecting={connecting} error={error} />
      )}
      {access && <PodcastSearch />}
    </Screen>
  );
}

function PodcastSearch() {
  const router = useRouter();
  const { podcastHelper } = useData();
  const [name, setName] = useState('');
  const { state, run } = useHelperCall<Podcast[]>();
  const search = () => {
    if (name.trim()) void run((access, options) => podcastHelper.find(access, name.trim(), options));
  };
  return (
    <FlatList
      data={state.status === 'done' ? state.value : []}
      keyExtractor={({ feed }) => feed}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.list}
      ListHeaderComponent={
        <View style={styles.form}>
          <TextField
            label={strings.podcasts.name}
            value={name}
            onChangeText={setName}
            onSubmitEditing={search}
            returnKeyType="search"
            autoCorrect={false}
          />
          <Button label={strings.podcasts.search} disabled={!name.trim()} onPress={search} />
          <CallStatus state={state} onRetry={search} />
        </View>
      }
      ListEmptyComponent={
        state.status === 'done' ? (
          <EmptyState title={strings.podcasts.noneFound} hint={strings.podcasts.noneFoundHint} />
        ) : undefined
      }
      renderItem={({ item: { title, author, feed } }) => (
        <Card
          onPress={() => router.push({ pathname: '/podcasts/episodes', params: { feed, title } })}>
          <AppText variant="heading">{title}</AppText>
          <AppText color="textSecondary">{author}</AppText>
        </Card>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: spacing.l, paddingBottom: spacing.xl, gap: spacing.m },
  form: { gap: spacing.m },
});
