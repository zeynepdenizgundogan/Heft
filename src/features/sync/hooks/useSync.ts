import { createContext, use, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { ServerError, useData } from '@/data';
import { useSession } from '@/features/account';

/** Long enough to send a few words together. */
const SOON_MS = 2_000;
const RETRY_MS = 60_000;

/** `waiting` is for internet, or for a server that has a problem. */
export type SyncState = 'busy' | 'done' | 'waiting' | 'full';

export const SyncContext = createContext<SyncState>('busy');
export const useSyncState = () => use(SyncContext);

/**
 * Keeps this device the same as the others: when Heft opens, comes back to the screen or leaves it,
 * soon after the user changes something, and again after a while when it failed.
 */
export function useSync(): SyncState {
  const { sync, announcer } = useData();
  const { session, expire } = useSession();
  const [state, setState] = useState<SyncState>('busy');

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let running = false;
    let again = false;

    const plan = (delay: number) => {
      clearTimeout(timer);
      timer = setTimeout(run, delay);
    };
    async function run() {
      clearTimeout(timer);
      if (running) {
        again = true;
        return;
      }
      running = true;
      // The message about a full server stays until there is room.
      setState((last) => (last === 'full' ? last : 'busy'));
      try {
        const onNews = () => announcer.tell('elsewhere');
        const { full } = await sync(session, { signal, onNews });
        if (signal.aborted) return;
        setState(full ? 'full' : 'done');
      } catch (error) {
        if (signal.aborted) return;
        if (error instanceof ServerError && error.problem === 'signedOut') return void expire();
        setState('waiting');
        plan(RETRY_MS);
      } finally {
        running = false;
      }
      if (again) {
        again = false;
        plan(SOON_MS);
      }
    }

    void run();
    const stopListening = announcer.listen((origin) => {
      if (origin !== 'here') return;
      if (running) again = true;
      else plan(SOON_MS);
    });
    const appState = AppState.addEventListener('change', () => void run());
    return () => {
      controller.abort();
      clearTimeout(timer);
      stopListening();
      appState.remove();
    };
  }, [sync, announcer, session, expire]);

  return state;
}
