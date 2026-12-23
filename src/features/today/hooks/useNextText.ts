import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useData } from '@/data';
import { useAsyncError } from '@/shared/lib/useAsyncError';

import { nextText, type NextText } from '../model/continueReading';

/** The text to continue. Undefined while loading, null when the library is empty. */
export function useNextText(): NextText | null | undefined {
  const { library, preferences } = useData();
  const [next, setNext] = useState<NextText | null>();
  const fail = useAsyncError();

  useFocusEffect(
    useCallback(() => {
      preferences
        .load()
        .then(({ lastReadTextId }) => setNext(nextText(library, lastReadTextId)))
        .catch(fail);
    }, [library, preferences, fail]),
  );

  return next;
}
