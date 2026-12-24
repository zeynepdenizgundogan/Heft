import { clauseAround } from './clauses';
import type { Token } from './parseText';

/** `any` is for "sich", "uns" and "euch", which look the same in both cases. */
export type Reflexive = 'accusative' | 'dative' | 'any';

const PRONOUNS = new Map<string, { subject: string; kind: Reflexive }>([
  ['mich', { subject: 'ich', kind: 'accusative' }],
  ['mir', { subject: 'ich', kind: 'dative' }],
  ['dich', { subject: 'du', kind: 'accusative' }],
  ['dir', { subject: 'du', kind: 'dative' }],
  ['uns', { subject: 'wir', kind: 'any' }],
  ['euch', { subject: 'ihr', kind: 'any' }],
]);
/** Whom a command talks to. */
const TOLD = new Set(['dich', 'dir', 'euch']);

/** Whether the verb at `index` is about its own subject: "ich … mich", but not "das … mich". */
export function reflexiveIn(tokens: Token[], index: number): Reflexive | null {
  const clause = clauseAround(tokens, index);
  const lower = (at: number) => tokens[at]?.text.toLowerCase() ?? '';
  const words = clause.map(lower);
  if (words.includes('sich')) return 'any';

  const isCommand = clause.every((at) => at > index) && !tokens.at(-1)?.text.includes('?');
  const withZu = lower(index - 2) === 'zu' || /^\p{Ll}+zu\p{Ll}+n$/u.test(tokens[index]!.text);
  // "Ich versuche, mich zu erinnern": the subject is in the other clause.
  const subjects = withZu ? tokens.map((token) => token.text.toLowerCase()) : words;
  for (const word of words) {
    const pronoun = PRONOUNS.get(word);
    if (pronoun && (subjects.includes(pronoun.subject) || (isCommand && TOLD.has(word)))) return pronoun.kind;
  }
  return null;
}
