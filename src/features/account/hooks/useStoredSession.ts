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
      await sessions.keep(session, stay);
      setStored({ status: 'in', session });
    },
    [sessions],
  );

  const leave = useCallback(
    (expired: boolean) => {
      sessions
        .forget()
        .then(() => setStored({ status: 'out', expired }))
        .catch(fail);
    },
    [sessions, fail],
  );
  const expire = useCallback(() => leave(true), [leave]);
  const logOut = useCallback(() => {
    // Without internet the server keeps a session that no device knows any more.
    if (stored.status === 'in') account.logOut(stored.session).catch(() => undefined);
    leave(false);
  }, [account, stored, leave]);

  return { stored, logIn, logOut, expire };
}
