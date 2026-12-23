import { useEffect, useState } from 'react';

import { useAsyncError } from '@/shared/lib/useAsyncError';

import type { AppData } from './DataProvider';
import { createAccount } from './heftServer/account';
import { createAsk } from './heftServer/ask';
import { createPodcastHelper } from './heftServer/podcastHelper';
import { createSessionStore } from './heftServer/sessionStore';
import { openRepositories } from './openRepositories';
import type { ContentItem } from './types';

/** Opens this device's storage once. Null until it is ready. */
export function useOpenData(library: ContentItem[]): AppData | null {
  const [data, setData] = useState<AppData | null>(null);
  const fail = useAsyncError();
  useEffect(() => {
    openRepositories()
      .then((repositories) => {
        const ask = createAsk();
        setData({
          ...repositories,
          library,
          account: createAccount(ask),
          sessions: createSessionStore(repositories.preferences),
          podcastHelper: createPodcastHelper(ask),
        });
      })
      .catch(fail);
  }, [library, fail]);
  return data;
}
