/** A silent player for component tests. `sound` lets a test move the time forward. */
import { act } from '@testing-library/react-native';
import { useMemo, useSyncExternalStore } from 'react';

const STOPPED = {
  playing: false,
  currentTime: 0,
  duration: 60,
  error: null as string | null,
  playbackRate: 1,
};
type Status = typeof STOPPED;

let status: Status = STOPPED;
const listeners = new Set<(status: Status) => void>();
const update = (change: Partial<Status>) => {
  status = { ...status, ...change };
  listeners.forEach((listener) => listener(status));
};

let uri: string | null = null;
/** A new source makes a new player, which has forgotten its place and its speed. */
const createPlayer = (source: { uri: string } | null) => {
  uri = source?.uri ?? null;
  status = { ...STOPPED, duration: uri === null ? 0 : STOPPED.duration };
  return {
    get playing() {
      return status.playing;
    },
    play: () => update({ playing: uri !== null, error: null }),
    pause: () => update({ playing: false, error: null }),
    seekTo: async (currentTime: number) => update({ currentTime }),
    setPlaybackRate: (playbackRate: number) => update({ playbackRate }),
    addListener: (_event: string, listener: (status: Status) => void) => {
      listeners.add(listener);
      return { remove: () => listeners.delete(listener) };
    },
  };
};

export const sound = {
  now: () => ({ ...status, uri }),
  fail: () => act(async () => update({ playing: false, error: 'Playback error' })),
  reset: () => {
    status = STOPPED;
    listeners.clear();
  },
  moveTo: (currentTime: number) => act(async () => update({ currentTime })),
};

export const useAudioPlayer = (source: { uri: string } | null) => {
  const key = JSON.stringify(source);
  return useMemo(() => createPlayer(JSON.parse(key)), [key]);
};
export const setAudioModeAsync = async () => undefined;
export const useAudioPlayerStatus = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => status,
  );
