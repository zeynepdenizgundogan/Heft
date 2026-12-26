import { useCallback, useEffect, useRef, useState } from 'react';
import type { FlatList, GestureResponderEvent } from 'react-native';

const RETRY_MS = 60;
/** So long after the last scrolling by hand, the page goes back to the sentence that is spoken. */
const RETURN_MS = 5000;
/** A finger that rests on the page shakes less than this. */
const SCROLL_PX = 10;

const placeOf = ({ nativeEvent }: GestureResponderEvent) => nativeEvent.touches[0]?.pageY ?? 0;

interface FollowOptions {
  /** The list is on the screen. */
  ready: boolean;
  animated: boolean;
  playing: boolean;
}

/** Keeps the current sentence in view. Who scrolls by hand can look around for a while. */
export function useFollow(current: number, { ready, animated, playing }: FollowOptions) {
  const list = useRef<FlatList>(null);
  const touchedAt = useRef(0);
  const dragging = useRef(false);
  const [following, setFollowing] = useState(true);
  const follow = useCallback(() => {
    // The end of a touch gets lost when its row has left the page.
    dragging.current = false;
    setFollowing(true);
  }, []);

  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const returnLater = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(follow, RETURN_MS);
  }, [follow]);
  const lookingAround = playing && !following;
  useEffect(() => {
    if (lookingAround) returnLater();
    return () => clearTimeout(timer.current);
  }, [lookingAround, returnLater]);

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

  const stopDragging = () => (dragging.current = false);
  /** Following scrolls the list too, so only a finger or a wheel counts as scrolling by hand. */
  const listProps = {
    ref: list,
    onScrollToIndexFailed,
    onTouchStart: (event: GestureResponderEvent) => {
      dragging.current = false;
      touchedAt.current = placeOf(event);
    },
    onTouchMove: (event: GestureResponderEvent) => {
      if (Math.abs(placeOf(event) - touchedAt.current) > SCROLL_PX) dragging.current = true;
    },
    onTouchEnd: stopDragging,
    // The phone took over, because the user is marking something.
    onTouchCancel: stopDragging,
    onScroll: () => {
      if (dragging.current) setFollowing(false);
      // The page still rolls on after the finger has left.
      if (lookingAround) returnLater();
    },
    onWheel: () => setFollowing(false),
  };

  return { listProps, following, follow };
}
