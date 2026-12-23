import { useCallback, useEffect, useMemo, useState } from 'react';

import { useData } from '@/data';
import { useAsyncError } from '@/shared/lib/useAsyncError';

import { parseText, stepFontSize } from '../model';

interface Selection {
  paragraph: number;
  token: number;
}

/** One open text: its paragraphs, the text size and the tapped word. */
export function useReader(textId: string) {
  const { library, preferences } = useData();
  const item = library.find((candidate) => candidate.id === textId) ?? null;
  const paragraphs = useMemo(() => parseText(item?.body ?? ''), [item]);
  const [fontSize, setFontSize] = useState<number | null>(null);
  const [selection, setSelection] = useState<Selection | null>(null);
  const fail = useAsyncError();

  useEffect(() => {
    preferences
      .load()
      .then(({ readerFontSize }) => setFontSize(readerFontSize))
      .catch(fail);
  }, [preferences, fail]);

  const foundId = item?.id;
  useEffect(() => {
    if (foundId !== undefined) preferences.set('lastReadTextId', foundId).catch(fail);
  }, [preferences, foundId, fail]);

  const changeFontSize = (direction: 1 | -1) => {
    if (fontSize === null) return;
    const next = stepFontSize(fontSize, direction);
    setFontSize(next);
    preferences.set('readerFontSize', next).catch(fail);
  };

  const select = useCallback(
    (paragraph: number, token: number) => setSelection({ paragraph, token }),
    [],
  );
  const clearSelection = useCallback(() => setSelection(null), []);

  const canStep = (direction: 1 | -1) =>
    fontSize !== null && stepFontSize(fontSize, direction) !== fontSize;

  return { item, paragraphs, fontSize, canStep, changeFontSize, selection, select, clearSelection };
}
