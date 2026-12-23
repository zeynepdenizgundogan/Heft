import { useMemo } from 'react';

import { useData } from '@/data';
import { countWords } from '@/shared/lib/word';

/** The texts in the library, with what the list shows about each of them. */
export function useLibrary() {
  const { library } = useData();
  return useMemo(
    () => library.map((item) => ({ item, wordCount: countWords(item.body) })),
    [library],
  );
}
