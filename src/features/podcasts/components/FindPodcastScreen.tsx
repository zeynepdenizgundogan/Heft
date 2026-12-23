import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { strings } from '@/shared/strings';
import { spacing } from '@/shared/theme';
import { AppText, Button, Card, EmptyState, Screen, TextField } from '@/shared/ui';

import { usePodcastSearch } from '../hooks/usePodcastSearch';
import { CallStatus } from './CallStatus';

export function FindPodcastScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const { state, search: find } = usePodcastSearch();
  const search = () => {
    if (name.trim()) find(name.trim());
  };
  return (
    <Screen title={strings.library.findPodcast} backTo="/library">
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
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: spacing.l, paddingBottom: spacing.xl, gap: spacing.m },
  form: { gap: spacing.m },
});
