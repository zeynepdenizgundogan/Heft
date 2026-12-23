import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useData, type Episode } from '@/data';

const UPDATE_MS = 250;
const SAVE_EVERY_SECONDS = 5;
const NEAR_SECONDS = 1.5;

/** Plays an episode from where the user stopped, and remembers the place. */
export function usePlayback(episode: Episode, uri: string) {
  const { episodes } = useData();
  const player = useAudioPlayer({ uri }, { updateInterval: UPDATE_MS });
  const status = useAudioPlayerStatus(player);
  /** Where to play from. iPhones may ignore it until the sound really starts, so it is checked then. */
  const target = useRef<number | null>(episode.position);
  /** The time to show until the player has reached the target. */
  const [shown, setShown] = useState<number | null>(episode.position);
  const time = shown ?? status.currentTime;

  const seek = useCallback(
    (seconds: number) => {
      const start = Math.max(0, seconds);
      target.current = start;
      setShown(start);
      void player.seekTo(start);
    },
    [player],
  );

  useEffect(() => {
    void setAudioModeAsync({ playsInSilentMode: true });
  }, []);

  useEffect(() => {
    const subscription = player.addListener('playbackStatusUpdate', ({ playing, currentTime }) => {
      if (target.current === null || !playing) return;
      if (Math.abs(currentTime - target.current) > NEAR_SECONDS) {
        void player.seekTo(target.current);
      } else {
        target.current = null;
        setShown(null);
      }
    });
    return () => subscription.remove();
  }, [player]);

  const latest = useRef(time);
  useEffect(() => {
    latest.current = time;
  }, [time]);
  const save = useCallback(
    // Losing the place is not worth an error message.
    () => void episodes.setPosition(episode.id, latest.current).catch(() => undefined),
    [episodes, episode.id],
  );
  const savedPart = Math.floor(time / SAVE_EVERY_SECONDS);
  useEffect(save, [save, savedPart, status.playing]);
  useEffect(() => save, [save]);

  const playFrom = useCallback(
    (seconds: number) => {
      seek(seconds);
      player.play();
    },
    [seek, player],
  );

  return {
    time,
    duration: status.duration || (episode.seconds ?? 0),
    playing: status.playing,
    failed: Boolean(status.error),
    play: useCallback(() => playFrom(latest.current), [playFrom]),
    pause: useCallback(() => player.pause(), [player]),
    playFrom,
    back: useCallback((seconds: number) => seek(latest.current - seconds), [seek]),
  };
}
