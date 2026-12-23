import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { useData, type Episode, type FeedEpisode } from '@/data';
import { useReducedMotion } from '@/shared/lib/useReducedMotion';
import { strings } from '@/shared/strings';
import { spacing } from '@/shared/theme';
import { BottomSheet, EmptyState, Screen, TextField } from '@/shared/ui';

import { useEpisodes } from '../hooks/useEpisodes';
import { useHelperCall } from '../hooks/useHelperCall';
import type { PickedEpisode } from '../model/createEpisode';
import { CallStatus } from './CallStatus';
import { FeedEpisodeRow } from './FeedEpisodeRow';
import { PrepareSheet } from './PrepareSheet';

/** All episodes of a podcast. Tapping one prepares it, or opens it when it is on this device. */
export function EpisodesScreen({ feed, title }: { feed: string; title: string }) {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const { podcastHelper } = useData();
  const { state, run } = useHelperCall<FeedEpisode[]>();
  const onDevice = useEpisodes();
  const [filter, setFilter] = useState('');
  const [picked, setPicked] = useState<PickedEpisode | null>(null);

  const load = useCallback(
    () => void run((access, options) => podcastHelper.episodes(access, feed, options)),
    [run, podcastHelper, feed],
  );
  useEffect(load, [load]);

  const open = useCallback(
    ({ id }: Episode) =>
      router.push({ pathname: '/listen/[episodeId]', params: { episodeId: id } }),
    [router],
  );
  const openPrepared = useCallback(
    (episode: Episode) => {
      setPicked(null);
      open(episode);
    },
    [open],
  );
  const shown = useMemo(() => {
    const wanted = filter.trim().toLowerCase();
    const all = state.status === 'done' ? state.value : [];
    return wanted ? all.filter((episode) => episode.title.toLowerCase().includes(wanted)) : all;
  }, [state, filter]);

  return (
    <Screen title={title} backTo="/podcasts">
      <FlatList
        data={shown}
        keyExtractor={({ id }) => id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.header}>
            {state.status === 'done' && (
              <TextField
                label={strings.podcasts.filter}
                value={filter}
                onChangeText={setFilter}
                autoCorrect={false}
              />
            )}
            <CallStatus state={state} onRetry={load} />
          </View>
        }
        ListEmptyComponent={
          state.status === 'done' ? (
            <EmptyState
              title={strings.podcasts.noEpisodes}
              hint={strings.podcasts.noEpisodesHint}
            />
          ) : undefined
        }
        renderItem={({ item }) => {
          const saved = onDevice?.find((one) => one.feed === feed && one.feedId === item.id);
          return (
            <FeedEpisodeRow
              episode={item}
              onDevice={saved !== undefined}
              onPress={() =>
                saved ? open(saved) : setPicked({ podcast: title, feed, episode: item })
              }
            />
          );
        }}
      />
      {picked && (
        <BottomSheet onClose={() => setPicked(null)} animated={!reducedMotion}>
          <PrepareSheet picked={picked} onReady={openPrepared} />
        </BottomSheet>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { paddingBottom: spacing.xl },
  header: { paddingHorizontal: spacing.l, paddingBottom: spacing.m, gap: spacing.m },
});
