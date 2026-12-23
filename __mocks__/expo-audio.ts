/** A silent player for component tests. `sound` lets a test move the time forward. */
import { act } from '@testing-library/react-native';
import { useSyncExternalStore } from 'react';

const STOPPED = { playing: false, currentTime: 0, duration: 60, error: null, playbackRate: 1 };
type Status = typeof STOPPED;

let status: Status = STOPPED;
const listeners = new Set<(status: Status) => void>();
const update = (change: Partial<Status>) => {
  status = { ...status, ...change };
  listeners.forEach((listener) => listener(status));
};

const player = {
  get playing() {
    return status.playing;
  },
  play: () => update({ playing: true }),
  pause: () => update({ playing: false }),
  seekTo: async (currentTime: number) => update({ currentTime }),
  setPlaybackRate: (playbackRate: number) => update({ playbackRate }),
  addListener: (_event: string, listener: (status: Status) => void) => {
    listeners.add(listener);
    return { remove: () => listeners.delete(listener) };
  },
};

export const sound = {
  now: () => status,
  reset: () => {
    status = STOPPED;
    listeners.clear();
  },
  moveTo: (currentTime: number) => act(async () => update({ currentTime })),
};

export const useAudioPlayer = () => player;
export const setAudioModeAsync = async () => undefined;
export const useAudioPlayerStatus = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => status,
  );
