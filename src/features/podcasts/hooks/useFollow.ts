import { useCallback, useEffect, useRef, useState } from 'react';
import type { FlatList } from 'react-native';

const RETRY_MS = 60;

/** Keeps the current sentence in view until the user scrolls by hand. */
export function useFollow(current: number, animated: boolean) {
  const list = useRef<FlatList>(null);
  const [following, setFollowing] = useState(true);

  const show = useCallback(
    (index: number) => {
      if (index >= 0) list.current?.scrollToIndex({ index, viewPosition: 0.3, animated });
    },
    [animated],
  );

  useEffect(() => {
    if (following) show(current);
  }, [following, show, current]);

  /** Far rows have no known place yet. Goes near the row first, which makes the list measure it. */
  const onScrollToIndexFailed = useCallback(
    ({ index, averageItemLength }: { index: number; averageItemLength: number }) => {
      list.current?.scrollToOffset({ offset: index * averageItemLength, animated: false });
      setTimeout(() => show(index), RETRY_MS);
    },
    [show],
  );

  return {
    list,
    following,
    follow: useCallback(() => setFollowing(true), []),
    stopFollowing: useCallback(() => setFollowing(false), []),
    onScrollToIndexFailed,
  };
}
