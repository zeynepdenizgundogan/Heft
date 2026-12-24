import { useMemo } from 'react';

import { useData, useStored } from '@/data';

import { marksByPart } from '../model/marks';

/** The colored pieces of a text or an episode, by part. */
export function useMarks(textId: string) {
  const data = useData();
  const words = useStored(data.words.list);
  const sentences = useStored(data.sentences.list);
  return useMemo(() => {
    const all = [
      // A word shows its own color, also when a sentence is just that word.
      ...(words ?? []).flatMap(({ marks = [] }) => marks),
      ...(sentences ?? []).map(({ mark }) => mark),
    ];
    return marksByPart(all.filter((mark) => mark.textId === textId));
  }, [words, sentences, textId]);
}
