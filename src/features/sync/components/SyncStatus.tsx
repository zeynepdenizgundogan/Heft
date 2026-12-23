import { strings } from '@/shared/strings';
import { AppText } from '@/shared/ui';

import { useSyncState } from '../hooks/useSync';

/** Whether this device is the same as the others. */
export function SyncStatus() {
  return <AppText color="textSecondary">{strings.sync[useSyncState()]}</AppText>;
}

/** Tells that new episodes can't reach the other devices. Nothing is shown otherwise. */
export function ServerFull() {
  if (useSyncState() !== 'full') return null;
  return <AppText color="error">{strings.sync.full}</AppText>;
}
