import { createContext, use } from 'react';

import type { Session } from '@/data';

export interface OpenSession {
  session: Session;
  /** Shows the log-in page. Everything saved on this device stays. */
  logOut: () => void;
  /** For when the server no longer knows this session. Resolves when the app has moved on. */
  expire: () => Promise<void>;
}

export const SessionContext = createContext<OpenSession | null>(null);

/** Who is logged in. Every screen below the `AccountGate` can ask. */
export function useSession(): OpenSession {
  const open = use(SessionContext);
  if (open === null) throw new Error('useSession needs an AccountGate above it.');
  return open;
}
