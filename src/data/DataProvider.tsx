import { createContext, use, type PropsWithChildren } from 'react';

import type { Announcer } from './sync/announce';
import type { Sync } from './sync/sync';
import type {
  Account,
  Bookshelf,
  BookStore,
  ContentItem,
  OnlineDictionary,
  PodcastAudio,
  PodcastHelper,
  Repositories,
  SessionStore,
  SharedNotebook,
} from './types';

export interface AppData extends Repositories {
  library: ContentItem[];
  account: Account;
  sessions: SessionStore;
  podcastHelper: PodcastHelper;
  podcastAudio: PodcastAudio;
  dictionary: OnlineDictionary;
  notebook: SharedNotebook;
  /** Null on phones, where Heft has no books. */
  books: BookStore | null;
  bookshelf: Bookshelf;
  /** Tells when words, sentences or episodes change. */
  announcer: Announcer;
  sync: Sync;
}

const DataContext = createContext<AppData | null>(null);

export function DataProvider({ data, children }: PropsWithChildren<{ data: AppData }>) {
  return <DataContext value={data}>{children}</DataContext>;
}

export function useData(): AppData {
  const data = use(DataContext);
  if (data === null) throw new Error('useData needs a DataProvider above it.');
  return data;
}
