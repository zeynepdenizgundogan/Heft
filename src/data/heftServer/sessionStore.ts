import type { PreferencesRepository, Session, SessionStore } from '../types';
import { temporarySession } from './temporarySession';

/** Remembers who is logged in: on this device, or only until Heft is closed. */
export function createSessionStore(preferences: PreferencesRepository): SessionStore {
  return {
    load: async () => temporarySession.get() ?? (await preferences.load()).session,
    async keep(session: Session, stay: boolean) {
      if (stay) await preferences.set('session', session);
      else temporarySession.set(session);
    },
    async forget({ token }: Session) {
      if (temporarySession.get()?.token === token) temporarySession.set(null);
      const { session: kept } = await preferences.load();
      if (kept?.token === token) await preferences.set('session', null);
    },
  };
}
