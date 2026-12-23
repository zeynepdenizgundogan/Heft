import { useCallback, useEffect, useState } from 'react';

import { useData, type Session } from '@/data';
import { useAsyncError } from '@/shared/lib/useAsyncError';

type Stored =
  | { status: 'loading' }
  | { status: 'out'; expired: boolean }
  | { status: 'in'; session: Session };

/** Whether somebody is logged in on this device. Needs no internet. */
export function useStoredSession() {
  const { account, sessions } = useData();
  const [stored, setStored] = useState<Stored>({ status: 'loading' });
  const fail = useAsyncError();

  useEffect(() => {
    sessions
      .load()
      .then((session) =>
        setStored(session ? { status: 'in', session } : { status: 'out', expired: false }),
      )
      .catch(fail);
  }, [sessions, fail]);

  const logIn = useCallback(
    async (session: Session, stay: boolean) => {
      // With a full disk the session can't be kept. Heft still opens, so the user can make room.
      await sessions.keep(session, stay).catch(() => undefined);
      setStored({ status: 'in', session });
    },
    [sessions],
  );

  const session = stored.status === 'in' ? stored.session : null;
  const logOut = useCallback(() => {
    if (!session) return;
    // Without internet the server keeps a session that no device knows any more.
    account.logOut(session).catch(() => undefined);
    sessions
      .forget(session)
      .then(() => setStored({ status: 'out', expired: false }))
      .catch(fail);
  }, [account, sessions, session, fail]);

  const expire = useCallback(async () => {
    if (!session) return;
    try {
      await sessions.forget(session);
      // Another tab may have logged in again in the meantime.
      const newer = await sessions.load();
      setStored(newer ? { status: 'in', session: newer } : { status: 'out', expired: true });
    } catch (error) {
      fail(error);
    }
  }, [sessions, session, fail]);

  return { stored, logIn, logOut, expire };
}
