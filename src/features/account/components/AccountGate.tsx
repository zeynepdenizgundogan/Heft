import { useMemo, type PropsWithChildren } from 'react';

import { SessionContext } from '../hooks/useSession';
import { useStoredSession } from '../hooks/useStoredSession';
import { AccountPage } from './AccountPage';

/** Shows the app to the owner, and the log-in page to everybody else. */
export function AccountGate({ children }: PropsWithChildren) {
  const { stored, logIn, logOut, expire } = useStoredSession();
  const session = stored.status === 'in' ? stored.session : null;
  const openSession = useMemo(() => session && { session, logOut, expire }, [session, logOut, expire]);
  if (stored.status === 'loading') return null;
  if (stored.status === 'out') return <AccountPage expired={stored.expired} onEnter={logIn} />;
  return <SessionContext value={openSession}>{children}</SessionContext>;
}
