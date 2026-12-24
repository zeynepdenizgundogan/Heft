import { useEffect } from 'react';

import { ServerError, useData, type Dictionary } from '@/data';
import { useServerCall } from '@/features/account';
import { strings } from '@/shared/strings';

/** With a bad connection the short meaning is better than waiting. */
const LONGEST_WAIT = 6000;

/** Asks the dictionary on Heft's server. Without words it asks nothing. */
export function useLookUp(words: string[]) {
  const { dictionary } = useData();
  const { state, run } = useServerCall<Dictionary>();
  const asked = words.join('\n');
  useEffect(() => {
    if (asked === '') return;
    let timer: ReturnType<typeof setTimeout>;
    const tooLong = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new ServerError('offline')), LONGEST_WAIT);
    });
    void run((session, { signal }) =>
      Promise.race([dictionary.lookUp(session, asked.split('\n'), signal), tooLong]).finally(() =>
        clearTimeout(timer),
      ),
    );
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
