import { useCallback, useEffect, useRef, useState } from 'react';

import { ServerError, type HelperOptions, type Session } from '@/data';
import { useSession } from './useSession';

export type CallState<T> =
  | { status: 'idle' }
  | { status: 'busy'; waking: boolean }
  | { status: 'failed'; error: unknown }
  | { status: 'done'; value: T };

type Task<T> = (session: Session, options: HelperOptions) => Promise<T>;

/** Runs one task at a time on Heft's server. A new task or leaving the screen stops the old one. */
export function useServerCall<T>() {
  const { session, expire } = useSession();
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
        const onWaking = () => update({ status: 'busy', waking: true });
        update({ status: 'done', value: await task(session, { signal, onWaking }) });
      } catch (error) {
        if (error instanceof ServerError && error.problem === 'signedOut') await expire();
        update({ status: 'failed', error });
      }
    },
    [session, expire, stop],
  );

  const cancel = useCallback(() => {
    stop();
    setState({ status: 'idle' });
  }, [stop]);

  return { state, run, cancel };
}
