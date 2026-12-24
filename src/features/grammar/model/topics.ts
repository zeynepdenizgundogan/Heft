import type { Word } from './clauses';

/** What Heft can find and explain. */
export const TOPICS = [
  'subordinate', 'relative', 'verbSecond', 'pair',
  'perfect', 'pastPerfect', 'simplePast', 'future', 'passive', 'would', 'shouldHave', 'modal', 'separable', 'zuInfinitive', 'umZu',
  'dativePreposition', 'accusativePreposition', 'twoWayDative', 'twoWayAccusative', 'genitive', 'reflexive', 'daWord',
] as const;
export type Topic = (typeof TOPICS)[number];

export interface Finding {
  topic: Topic;
  words: Word[];
}
