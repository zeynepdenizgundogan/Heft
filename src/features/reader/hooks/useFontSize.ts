import { useEffect, useState } from 'react';

import { useData } from '@/data';
import { useAsyncError } from '@/shared/lib/useAsyncError';

import { stepFontSize } from '../model';

/** The size of reading text, the same everywhere. Null while loading. */
export function useFontSize() {
  const { preferences } = useData();
  const [fontSize, setFontSize] = useState<number | null>(null);
  const fail = useAsyncError();

  useEffect(() => {
    preferences
      .load()
      .then(({ readerFontSize }) => setFontSize(readerFontSize))
      .catch(fail);
  }, [preferences, fail]);

  const changeFontSize = (direction: 1 | -1) => {
    if (fontSize === null) return;
    const next = stepFontSize(fontSize, direction);
    setFontSize(next);
    preferences.set('readerFontSize', next).catch(fail);
  };

  const canStep = (direction: 1 | -1) =>
    fontSize !== null && stepFontSize(fontSize, direction) !== fontSize;

  return { fontSize, changeFontSize, canStep };
}
