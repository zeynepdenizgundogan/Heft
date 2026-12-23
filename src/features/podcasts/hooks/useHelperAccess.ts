import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useData, type HelperAccess } from '@/data';
import { useAsyncError } from '@/shared/lib/useAsyncError';

/** Whether this device may use the podcast helper, and connecting it with a token. */
export function useHelperAccess() {
  const { podcastHelper, preferences } = useData();
  /** Undefined while loading. */
  const [access, setAccess] = useState<HelperAccess | null>();
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const fail = useAsyncError();

  useFocusEffect(
    useCallback(() => {
      preferences
        .load()
        .then((stored) => setAccess(stored.podcastHelper))
        .catch(fail);
    }, [preferences, fail]),
  );

  const connect = async (token: string) => {
    setConnecting(true);
    setError(null);
    try {
      const connected = await podcastHelper.connect(token);
      await preferences.set('podcastHelper', connected);
      setAccess(connected);
    } catch (problem) {
      setError(problem);
    } finally {
      setConnecting(false);
    }
  };

  return { access, connect, connecting, error };
}
