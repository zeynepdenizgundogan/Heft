import { useCallback, useEffect, useRef, useState } from 'react';

import { HelperError, useData, type HelperAccess, type HelperOptions } from '@/data';

export type CallState<T> =
  | { status: 'idle' }
  | { status: 'busy'; waking: boolean }
  | { status: 'failed'; error: unknown }
  | { status: 'done'; value: T };

type Task<T> = (access: HelperAccess, options: HelperOptions) => Promise<T>;

/** Runs one task at a time on the podcast helper. A new task or leaving the screen stops the old one. */
export function useHelperCall<T>() {
  const { preferences } = useData();
  const [state, setState] = useState<CallState<T>>({ status: 'idle' });
  const running = useRef<AbortController | null>(null);

  const stop = useCallback(() => running.current?.abort(), []);
  useEffect(() => stop, [stop]);

  const run = useCallback(
    async (task: Task<T>) => {
      stop();
      const controller = new AbortController();
      running.current = controller;
      const { signal } = controller;
      const update = (next: CallState<T>) => {
        if (!signal.aborted) setState(next);
      };
      update({ status: 'busy', waking: false });
      try {
        const { podcastHelper: access } = await preferences.load();
        if (!access) throw new HelperError('token');
        const onWaking = () => update({ status: 'busy', waking: true });
        update({ status: 'done', value: await task(access, { signal, onWaking }) });
      } catch (error) {
        update({ status: 'failed', error });
      }
    },
    [preferences, stop],
  );

  return { state, run };
}
