import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useData, type Episode } from '@/data';

import type { AudioSource } from './useAudioSource';

const UPDATE_MS = 250;
const SAVE_EVERY_SECONDS = 5;
const NEAR_SECONDS = 1.5;
/** So close to the end, Play starts the episode again. */
const END_SECONDS = 1;

/** Plays an episode from where the user stopped, and remembers the place. */
export function usePlayback(episode: Episode, { uri, problem, findLink }: AudioSource) {
  const { episodes, announcer } = useData();
  const player = useAudioPlayer(uri === null ? null : { uri }, { updateInterval: UPDATE_MS });
  const status = useAudioPlayerStatus(player);
  /** Where to play from. iPhones may ignore it until the sound really starts, so it is checked then. */
  const target = useRef<number | null>(episode.position);
  /** The time to show until the player has reached the target. */
  const [shown, setShown] = useState<number | null>(episode.position);
  const time = shown ?? status.currentTime;
  const [speed, setSpeed] = useState(1);
  /** Play was tapped before there was a link. */
  const playWhenReady = useRef(false);
  const [waiting, setWaiting] = useState(false);
  /** Whether the user has asked for this sound. Only then is a new link worth asking for. */
  const asked = useRef(false);
  /** What Play has to do after the sound broke off. Null when nothing is wrong. */
  const [trouble, setTrouble] = useState<'playAgain' | 'findLink' | null>(null);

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

  const latest = useRef(time);
  useEffect(() => {
    latest.current = time;
  }, [time]);

  useEffect(() => {
    const subscription = player.addListener('playbackStatusUpdate', (now) => {
      if (now.error) {
        // A new player knows nothing about the place.
        target.current = latest.current;
        setShown(latest.current);
        const findNow = asked.current && findLink;
        asked.current = false;
        setTrouble((before) => before ?? (findLink && !findNow ? 'findLink' : 'playAgain'));
        // At once, so that the next tap on Play can start the sound right away.
        if (findNow) findNow();
        return;
      }
      if (target.current === null || !now.playing) return;
      if (Math.abs(now.currentTime - target.current) > NEAR_SECONDS) {
        void player.seekTo(target.current);
      } else {
        target.current = null;
        setShown(null);
      }
    });
    return () => subscription.remove();
  }, [player, findLink]);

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
      setTrouble(null);
      if (findLink && (uri === null || trouble === 'findLink')) {
        playWhenReady.current = true;
        setWaiting(true);
        // The first link may still be on its way.
        if (problem || trouble === 'findLink') findLink();
        return;
      }
      asked.current = true;
      player.play();
    },
    [seek, player, uri, findLink, trouble, problem],
  );
  useEffect(() => {
    if (uri === null || !playWhenReady.current) return;
    playWhenReady.current = false;
    asked.current = true;
    if (target.current !== null) void player.seekTo(target.current);
    player.play();
  }, [uri, player]);

  /** Pauses, and tells whether it was playing. */
  const interrupt = useCallback(() => {
    const wasPlaying = player.playing || playWhenReady.current;
    playWhenReady.current = false;
    setWaiting(false);
    player.pause();
    return wasPlaying;
  }, [player]);

  // "high" keeps the voice from getting deeper or higher.
  useEffect(() => player.setPlaybackRate(speed, 'high'), [player, speed]);

  const duration = status.duration || (episode.seconds ?? 0);
  const atEnd = () => duration > 0 && duration - latest.current < END_SECONDS;
  return {
    time,
    duration,
    playing: status.playing,
    waiting: waiting && uri === null,
    failed: trouble !== null,
    play: () => playFrom(atEnd() ? 0 : latest.current),
    pause: useCallback(() => player.pause(), [player]),
    playFrom,
    interrupt,
    speed,
    changeSpeed: setSpeed,
    back: useCallback((seconds: number) => seek(latest.current - seconds), [seek]),
  };
}
