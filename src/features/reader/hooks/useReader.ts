import { useCallback, useEffect, useMemo, useState } from 'react';

import { useData } from '@/data';
import { useAsyncError } from '@/shared/lib/useAsyncError';

import { parseText, plainText } from '../model';
import { useFontSize } from './useFontSize';

interface Selection {
  paragraph: number;
  token: number;
}

/** One open text: its paragraphs, the text size and the tapped word. */
export function useReader(textId: string) {
  const { library, preferences } = useData();
  const item = library.find((candidate) => candidate.id === textId) ?? null;
  const paragraphs = useMemo(() => parseText(item?.body ?? ''), [item]);
  const parts = useMemo(() => paragraphs.map(plainText), [paragraphs]);
  const size = useFontSize();
  const [selection, setSelection] = useState<Selection | null>(null);
  const fail = useAsyncError();

  const foundId = item?.id;
  useEffect(() => {
    if (foundId !== undefined) preferences.set('lastReadTextId', foundId).catch(fail);
  }, [preferences, foundId, fail]);

  const select = useCallback(
    (paragraph: number, token: number) => setSelection({ paragraph, token }),
    [],
  );
  const clearSelection = useCallback(() => setSelection(null), []);

  return { item, paragraphs, parts, ...size, selection, select, clearSelection };
}
