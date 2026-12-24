import type { DictionaryEntry } from '@/data';
import { entryWithMeaning } from '@/features/words';

import { breakBetween, clauseAround, goesOn } from './clauses';
import type { Token } from './parseText';
import { isPreposition } from './prepositions';

const SHOWS_CASE =
  /^(der|dem|den|des|das|die|(ein|kein|mein|dein|sein|ihr|unser|eur|dies|jed|jen|welch)(e[mnrs]?)?|mir|mich|dir|dich|ihm|ihnen|ihn|uns|euch|sich)$/;

interface Place {
  tokens: Token[];
  at: number;
  /** The base forms of the verbs in the sentence. */
  verbs: (string | null)[];
  /** The short meaning in the glossary. Null if it does not have the word. */
  meaning: string | null;
}

/**
 * Which of the words with this spelling stands here. "während" is a conjunction or a preposition.
 * Null when the glossary means one that the dictionary does not have.
 */
export function entryHere(entries: DictionaryEntry[], place: Place): DictionaryEntry | null {
  const { tokens, at, verbs, meaning } = place;
  const ofKind = (kind: string) => entries.find((entry) => entry.kind === kind);
  const next = tokens[at + 2]?.text ?? '';

  const conjunction = ofKind('conjunction');
  const preposition = ofKind('preposition');
  if (conjunction && preposition && opensClause(tokens, at, verbs)) return conjunction;
  // "zu gehen" and "zu teuer"
  if (tokens[at]!.text === 'zu' && /^\p{Ll}/u.test(next) && isPreposition(tokens, at)) {
    // "zu sein." is not "zu sein…em Haus".
    const isVerb = verbs[at + 2] === next && (!SHOWS_CASE.test(next) || !goesOn(tokens, at + 2));
    const other = isVerb ? ofKind('particle') : SHOWS_CASE.test(next) ? undefined : ofKind('adverb');
    if (other) return other;
  }
  const meant = meaning === null ? entries[0] : entryWithMeaning(entries, meaning);
  if (preposition && isPreposition(tokens, at)) {
    const mayBeOne = !meant || meant.kind === 'preposition' || meant.kind === 'conjunction';
    if (mayBeOne || SHOWS_CASE.test(next) || /^\p{Lu}/u.test(next)) return preposition;
  }
  return meant ?? null;
}

/** Whether a clause starts here that has all its verbs at the end. */
function opensClause(tokens: Token[], at: number, verbs: (string | null)[]): boolean {
  if (at > 0 && !breakBetween(tokens, at - 1, at)) return false;
  const rest = clauseAround(tokens, at).filter((index) => index > at);
  const first = rest.findIndex((index) => verbs[index]);
  return first !== -1 && rest.slice(first).every((index) => verbs[index]);
}
