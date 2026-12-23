import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useData, type Episode } from '@/data';

const UPDATE_MS = 250;
const SAVE_EVERY_SECONDS = 5;
const NEAR_SECONDS = 1.5;
/** So close to the end, Play starts the episode again. */
const END_SECONDS = 1;

/** Plays an episode from where the user stopped, and remembers the place. */
export function usePlayback(episode: Episode, uri: string) {
  const { episodes, announcer } = useData();
  const player = useAudioPlayer({ uri }, { updateInterval: UPDATE_MS });
  const status = useAudioPlayerStatus(player);
  /** Where to play from. iPhones may ignore it until the sound really starts, so it is checked then. */
  const target = useRef<number | null>(episode.position);
  /** The time to show until the player has reached the target. */
  const [shown, setShown] = useState<number | null>(episode.position);
  const time = shown ?? status.currentTime;
  const [speed, setSpeed] = useState(1);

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
  const saved = useRef(episode.position);
  /** When we were at the saved place. */
  const placeFrom = useRef(episode.listenedAt);
  const save = useCallback(async () => {
    if (latest.current === saved.current) return;
    saved.current = latest.current;
    placeFrom.current = Date.now();
    // Losing the place is not worth an error message.
    await episodes.setPosition(episode.id, saved.current, placeFrom.current).catch(() => undefined);
  }, [episodes, episode.id]);
  const savedPart = Math.floor(time / SAVE_EVERY_SECONDS);
  useEffect(() => void save(), [save, savedPart]);

  const listened = useRef(false);
  /** Other devices hear about the new place when the user stops listening. */
  const stopListening = useCallback(async () => {
    if (!listened.current) return;
    listened.current = false;
    await save();
    announcer.tell('here');
  }, [save, announcer]);
  useEffect(() => {
    if (status.playing) listened.current = true;
    else void stopListening();
  }, [status.playing, stopListening]);
  useEffect(() => () => void stopListening(), [stopListening]);

  useEffect(
    () =>
      announcer.listen(async (origin) => {
        // While it plays here, this is the latest place.
        if (origin === 'here' || player.playing) return;
        const news = (await episodes.list()).find(({ id }) => id === episode.id);
        if (!news || player.playing || news.listenedAt <= placeFrom.current) return;
        placeFrom.current = news.listenedAt;
        saved.current = news.position;
        seek(news.position);
      }),
    [announcer, episodes, episode.id, player, seek],
  );

  const playFrom = useCallback(
    (seconds: number) => {
      seek(seconds);
      player.play();
    },
    [seek, player],
  );

  /** Pauses, and returns a function that goes on if it was playing. */
  const interrupt = useCallback(() => {
    const wasPlaying = player.playing;
    player.pause();
    return () => {
      if (wasPlaying) playFrom(latest.current);
    };
  }, [player, playFrom]);

  const changeSpeed = useCallback(
    (next: number) => {
      // "high" keeps the voice from getting deeper or higher.
      player.setPlaybackRate(next, 'high');
      setSpeed(next);
    },
    [player],
  );

  const duration = status.duration || (episode.seconds ?? 0);
  return {
    time,
    duration,
    playing: status.playing,
    failed: Boolean(status.error),
    play: () => playFrom(duration - latest.current < END_SECONDS ? 0 : latest.current),
    pause: useCallback(() => player.pause(), [player]),
    playFrom,
    interrupt,
    speed,
    changeSpeed,
    back: useCallback((seconds: number) => seek(latest.current - seconds), [seek]),
  };
}
