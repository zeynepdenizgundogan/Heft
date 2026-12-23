import type { Session } from '../types';

const KEY = 'heft-session';

/**
 * Survives a reload, and is gone when the browser tab or the home screen app is closed. A browser
 * that reopens a closed tab brings it back.
 */
export const temporarySession = {
  get(): Session | null {
    const stored = sessionStorage.getItem(KEY);
    return stored ? JSON.parse(stored) : null;
  },
  set(session: Session | null) {
    if (session) sessionStorage.setItem(KEY, JSON.stringify(session));
    else sessionStorage.removeItem(KEY);
  },
};
