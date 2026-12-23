import { useEffect, useState } from 'react';

import { useAsyncError } from '@/shared/lib/useAsyncError';

import type { AppData } from './DataProvider';
import { openRepositories } from './openRepositories';
import { createPodcastHelper } from './podcastHelper/podcastHelper';
import type { ContentItem } from './types';

/** Opens this device's storage once. Null until it is ready. */
export function useOpenData(library: ContentItem[]): AppData | null {
  const [data, setData] = useState<AppData | null>(null);
  const fail = useAsyncError();
  useEffect(() => {
    openRepositories()
      .then((repositories) => setData({ ...repositories, library, podcastHelper: createPodcastHelper() }))
      .catch(fail);
  }, [library, fail]);
  return data;
}
