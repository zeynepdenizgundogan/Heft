import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useAsyncError } from '@/shared/lib/useAsyncError';

import { useData } from './DataProvider';

/**
 * Something from this device's storage. Undefined while loading. It is read again when the screen is
 * shown, and when something stored changes, also from another device.
 */
export function useStored<T>(read: () => Promise<T>): T | undefined {
  const { announcer } = useData();
  const [value, setValue] = useState<T>();
  const fail = useAsyncError();
  useFocusEffect(
    useCallback(() => {
      const load = () => void read().then(setValue).catch(fail);
      load();
      return announcer.listen(load);
    }, [read, announcer, fail]),
  );
  return value;
}
