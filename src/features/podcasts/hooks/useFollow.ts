import { useCallback, useEffect, useRef, useState } from 'react';
import type { FlatList } from 'react-native';

const RETRY_MS = 60;

interface FollowOptions {
  /** The list is on the screen. */
  ready: boolean;
  animated: boolean;
}

/** Keeps the current sentence in view until the user scrolls by hand. */
export function useFollow(current: number, { ready, animated }: FollowOptions) {
  const list = useRef<FlatList>(null);
  const touching = useRef(false);
  const [following, setFollowing] = useState(true);

  const show = useCallback(
    (index: number) => {
      if (index >= 0) list.current?.scrollToIndex({ index, viewPosition: 0.3, animated });
    },
    [animated],
  );

  useEffect(() => {
    if (ready && following) show(current);
  }, [ready, following, show, current]);

  /** Far rows have no known place yet. Goes near the row first, which makes the list measure it. */
  const onScrollToIndexFailed = useCallback(
    ({ index, averageItemLength }: { index: number; averageItemLength: number }) => {
      list.current?.scrollToOffset({ offset: index * averageItemLength, animated: false });
      setTimeout(() => show(index), RETRY_MS);
    },
    [show],
  );

  /** Following scrolls the list too, so only a finger or a wheel counts as scrolling by hand. */
  const listProps = {
    ref: list,
    onScrollToIndexFailed,
    onTouchStart: () => (touching.current = true),
    onTouchEnd: () => (touching.current = false),
    // The phone took over, because the user is marking something.
    onTouchCancel: () => (touching.current = false),
    onScroll: () => touching.current && setFollowing(false),
    onWheel: () => setFollowing(false),
  };

  return { listProps, following, follow: useCallback(() => setFollowing(true), []) };
}
