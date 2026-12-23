import { useState, type PropsWithChildren } from 'react';

import { useReducedMotion } from '@/shared/lib/useReducedMotion';
import { strings } from '@/shared/strings';
import { AppText, BottomSheet, Button, IconButton } from '@/shared/ui';

import { useSession } from '../hooks/useSession';

/** Opens a sheet that says who is logged in, and logs out. Children stand below the email. */
export function AccountButton({ children }: PropsWithChildren) {
  const { session, logOut } = useSession();
  const reducedMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  return (
    <>
      <IconButton icon="user" label={strings.account.open} onPress={() => setOpen(true)} />
      {open && (
        <BottomSheet onClose={() => setOpen(false)} animated={!reducedMotion}>
          <AppText variant="heading" accessibilityRole="header">
            {strings.account.open}
          </AppText>
          <AppText>{session.email}</AppText>
          {children}
          <AppText color="textSecondary">{strings.account.logOutHint}</AppText>
          <Button label={strings.account.logOut} onPress={logOut} />
        </BottomSheet>
      )}
    </>
  );
}
