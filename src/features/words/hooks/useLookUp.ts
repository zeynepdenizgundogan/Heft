import { useEffect } from 'react';

import { ServerError, useData, type Dictionary } from '@/data';
import { useServerCall } from '@/features/account';
import { strings } from '@/shared/strings';

/** Asks the dictionary on Heft's server. Without words it asks nothing. */
export function useLookUp(words: string[]) {
  const { dictionary } = useData();
  const { state, run } = useServerCall<Dictionary>();
  const asked = words.join('\n');
  useEffect(() => {
    if (asked === '') return;
    void run((session, { signal }) => dictionary.lookUp(session, asked.split('\n'), signal));
  }, [asked, dictionary, run]);

  const offline =
    state.status === 'failed' && state.error instanceof ServerError && state.error.problem === 'offline';
  return {
    busy: asked !== '' && (state.status === 'idle' || state.status === 'busy'),
    found: state.status === 'done' ? state.value : null,
    problem:
      state.status !== 'failed' ? null : offline ? strings.word.needsInternet : strings.word.noAnswer,
  };
}
