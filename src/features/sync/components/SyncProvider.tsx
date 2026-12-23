import type { PropsWithChildren } from 'react';

import { SyncContext, useSync } from '../hooks/useSync';

export function SyncProvider({ children }: PropsWithChildren) {
  return <SyncContext value={useSync()}>{children}</SyncContext>;
}
