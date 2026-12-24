import { casesIn } from './cases';
import { clausesOf, joined, type Word } from './clauses';
import { orderIn } from './order';
import type { Finding, Topic } from './topics';
import { verbsIn } from './verbs';

export type { Topic } from './topics';

export interface Found {
  topic: Topic;
  /** The words of the sentence that show it, as they are written. */
  words: string[];
}

const PAIRS = [
  ['nicht nur', 'sondern auch'], ['sowohl', 'als auch'], ['entweder', 'oder'], ['weder', 'noch'], ['zwar', 'aber'],
  ['je', 'desto'], ['je', 'umso'],
];

/** What the forms of the words show about the grammar. Where they may mean two things, nothing. */
export function findGrammar(text: string): Found[] {
  const clauses = clausesOf(text);
  const words = clauses.flatMap((clause) => clause.words);
  const all = clauses.flatMap((clause, index): Finding[] => {
    const order = orderIn(clause, clauses[index - 1]);
    const isDamit = order.some((one) => one.topic === 'subordinate' && one.words[0]!.lower === 'damit');
    const cases = casesIn(clause).filter(({ topic }) => !(isDamit && topic === 'daWord'));
    return sorted([...order, ...verbsIn(clause), ...cases], clause.words);
  });
  const texts = [...pairIn(words), ...all].map((one) => ({ topic: one.topic, words: one.words.map((word) => word.text) }));
  return texts.filter((one, index) => texts.findIndex((other) => same(one, other)) === index);
}

const same = (a: Found, b: Found) => a.topic === b.topic && a.words.join() === b.words.join();

/** In the order of the sentence. What starts at the same word stays as it is. */
function sorted(findings: Finding[], words: Word[]): Finding[] {
  const start = ({ words: [first] }: Finding) => {
    const at = words.indexOf(first!);
    return at === -1 ? words.findIndex(({ text }) => first!.text.startsWith(text)) : at;
  };
  return findings.toSorted((a, b) => start(a) - start(b));
}

function pairIn(words: Word[]): Finding[] {
  const find = (wanted: string, from: number) => {
    const parts = wanted.split(' ');
    return words.findIndex((_, at) => at >= from && parts.every((part, index) => words[at + index]?.lower === part));
  };
  return PAIRS.flatMap(([one, two]) => {
    const first = find(one!, 0);
    const second = first === -1 ? -1 : find(two!, first + 1);
    if (second === -1) return [];
    const take = (at: number, wanted: string) => joined(words.slice(at, at + wanted.split(' ').length));
    return [{ topic: 'pair' as const, words: [take(first, one!), take(second, two!)] }];
  });
}
