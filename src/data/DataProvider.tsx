import { createContext, use, type PropsWithChildren } from 'react';

import type { ContentItem, Repositories } from './types';

export interface AppData extends Repositories {
  library: ContentItem[];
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
