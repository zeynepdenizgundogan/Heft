import { useEffect, useState } from 'react';

import { useAsyncError } from '@/shared/lib/useAsyncError';

import type { AppData } from './DataProvider';
import { openBooks } from './books/openBooks';
import { createAccount } from './heftServer/account';
import { createAsk } from './heftServer/ask';
import { createBookshelf } from './heftServer/bookshelf';
import { createOnlineDictionary } from './heftServer/onlineDictionary';
import { createPodcastAudio } from './heftServer/podcastAudio';
import { createPodcastHelper } from './heftServer/podcastHelper';
import { createSessionStore } from './heftServer/sessionStore';
import { createSharedNotebook } from './heftServer/sharedNotebook';
import { openRepositories } from './openRepositories';
import { announceChanges, createAnnouncer } from './sync/announce';
import { createSync } from './sync/sync';
import type { ContentItem } from './types';

/** Opens this device's storage once. Null until it is ready. */
export function useOpenData(library: ContentItem[]): AppData | null {
  const [data, setData] = useState<AppData | null>(null);
  const fail = useAsyncError();
  useEffect(() => {
    openRepositories()
      .then((repositories) => {
        const ask = createAsk();
        const announcer = createAnnouncer();
        const notebook = createSharedNotebook(ask);
        setData({
          ...announceChanges(repositories, announcer),
          library,
          account: createAccount(ask),
          sessions: createSessionStore(repositories.preferences),
          podcastHelper: createPodcastHelper(ask),
          podcastAudio: createPodcastAudio(ask),
          dictionary: createOnlineDictionary(ask),
          notebook,
          books: openBooks(),
          bookshelf: createBookshelf(ask),
          announcer,
          // It gets the silent repositories, and tells once at the end.
          sync: createSync(repositories, notebook),
        });
      })
      .catch(fail);
  }, [library, fail]);
  return data;
}
