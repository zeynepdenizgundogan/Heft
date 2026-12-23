import { useRouter } from 'expo-router';

import { useData } from '@/data';
import { useAsyncError } from '@/shared/lib/useAsyncError';

/** Forgets a token that no longer works, and shows the form for a new one. */
export function useForgetToken(): () => void {
  const { preferences } = useData();
  const router = useRouter();
  const fail = useAsyncError();
  return () => {
    preferences
      .set('podcastHelper', null)
      .then(() => router.replace('/podcasts'))
      .catch(fail);
  };
}
