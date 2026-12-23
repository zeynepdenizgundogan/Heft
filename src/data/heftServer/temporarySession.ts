import type { Session } from '../types';

let session: Session | null = null;

/** Gone when the app is closed. */
export const temporarySession = {
  get: () => session,
  set(next: Session | null) {
    session = next;
  },
};
