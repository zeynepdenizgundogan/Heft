import type { Sentence } from '@/data';

/** The sentence being spoken, or the last one spoken when nobody speaks. -1 before the first. */
export function sentenceAtTime(sentences: Sentence[], time: number): number {
  let low = 0;
  let high = sentences.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (sentences[middle]!.start <= time) low = middle + 1;
    else high = middle;
  }
  return low - 1;
}
