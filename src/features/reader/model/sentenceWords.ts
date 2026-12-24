import type { Dictionary, Glossary, WordDetails, WordSense } from '@/data';
import { entryWithMeaning, MOST_MEANINGS } from '@/features/words';
import { splitArticle } from '@/shared/lib/article';

import { lookUp } from './lookUp';
import type { Token } from './parseText';
import { clauseAround, fullForm, isPreposition, reflexiveIn, ruleAt } from './prepositions';
import { possibleSplitVerbs } from './verbParts';

/** As many as Heft's server answers at once. */
const MOST_WORDS = 40;
const PREPOSITION = 'preposition';

export interface Explained {
  /** With its article: "der Bahnhof". */
  word: string;
  details: WordDetails;
  /** Whether the first meaning goes with a preposition of this sentence. */
  here: boolean;
}

/** The forms to look a token up by, the best first. */
function forms(token: Token, glossary: Glossary): string[] {
  const entry = lookUp(token.text, glossary);
  const full = fullForm(token.text);
  const known = entry ? [splitArticle(entry.word).rest] : [token.text, token.text.toLowerCase()];
  return full === token.text.toLowerCase() ? known : [full, ...known];
}

function verbs(tokens: Token[], glossary: Glossary): (string | null)[] {
  return tokens.map((token) => {
    if (!token.isWord || token.text.toLowerCase() === 'bitte') return null;
    const base = lookUp(token.text, glossary)?.word ?? '';
    return /^\p{Ll}+n$/u.test(base) ? base : null;
  });
}

/** The words to look up when the one at `index` is tapped: itself, and what it may belong to. */
export function wordsToAsk(tokens: Token[], index: number, glossary: Glossary): string[] {
  const wholes = possibleSplitVerbs(tokens, verbs(tokens, glossary)).map(({ whole }) => whole);
  const around = clauseAround(tokens, index).flatMap((at) => forms(tokens[at]!, glossary));
  const all = [...forms(tokens[index]!, glossary), ...wholes.slice(0, MOST_WORDS / 2), ...around];
  return [...new Set(all)].slice(0, MOST_WORDS);
}

/** What the dictionary says about the word at `index`, the meaning of this sentence first. */
export function explain(
  tokens: Token[],
  index: number,
  glossary: Glossary,
  dictionary: Dictionary,
): Explained | null {
  const found = entryAt(tokens, index, glossary, dictionary);
  if (!found) return null;
  const { word, kind, ranked } = found;
  const senses = ranked.slice(0, MOST_MEANINGS).map(({ sense }) => sense);
  if (kind !== PREPOSITION) {
    return { word, details: { kind, senses }, here: ranked[0]?.rule != null };
  }
  const usedWith = userOf(tokens, index, glossary, dictionary);
  return { word, details: { kind, senses, ...(usedWith && { usedWith }) }, here: false };
}

function entryAt(tokens: Token[], index: number, glossary: Glossary, dictionary: Dictionary) {
  const split = splitVerbAt(tokens, index, glossary, dictionary);
  const base = split?.whole ?? forms(tokens[index]!, glossary).find((form) => Object.hasOwn(dictionary, form));
  const entries = base === undefined ? undefined : dictionary[base];
  if (base === undefined || !entries) return null;

  const short = lookUp(tokens[index]!.text, glossary);
  const entry =
    entries.find(({ kind }) => (split ? kind === 'verb' : kind === PREPOSITION && isPreposition(tokens, index))) ??
    entryWithMeaning(entries, short?.meaning ?? '') ??
    entries[0]!;
  const word = !split && short && splitArticle(short.word).rest === base ? short.word : base;
  return { word, kind: entry.kind, ranked: rank(entry.senses, entry.kind, tokens, split?.verb ?? index) };
}

/** The separable verb that the token is a part of. The nearest real verb gets the part. */
function splitVerbAt(tokens: Token[], index: number, glossary: Glossary, dictionary: Dictionary) {
  const real = possibleSplitVerbs(tokens, verbs(tokens, glossary)).filter(({ whole }) =>
    Object.hasOwn(dictionary, whole),
  );
  const nearest = real.filter(({ part }, at) => real.findIndex((other) => other.part === part) === at);
  return nearest.find(({ verb, part }) => verb === index || part === index);
}

/** Sorts the meanings by how well they go with the sentence. Equal ones stay in their order. */
function rank(senses: WordSense[], kind: string, tokens: Token[], index: number) {
  const toItself = kind === 'verb' && reflexiveIn(tokens, index);
  const clause = clauseAround(tokens, index);
  return senses
    .map((sense) => {
      const rule = clause.map((at) => ruleAt(sense, tokens, at)).find((one) => one !== null) ?? null;
      const reflexive = sense.grammar?.some((one) => one.startsWith('reflexive')) ?? false;
      return { sense, rule, reflexive, score: (rule ? 2 : 0) + (reflexive === toItself ? 1 : 0) };
    })
    .sort((a, b) => b.score - a.score);
}

/** The word that needs the preposition at `index`: "denken an + accusative". */
function userOf(tokens: Token[], index: number, glossary: Glossary, dictionary: Dictionary) {
  for (const at of clauseAround(tokens, index)) {
    const found = entryAt(tokens, at, glossary, dictionary);
    for (const { sense, reflexive } of found?.ranked ?? []) {
      const rule = ruleAt(sense, tokens, index);
      if (found && rule) return `${reflexive ? 'sich ' : ''}${found.word} ${rule}`;
    }
  }
  return undefined;
}
