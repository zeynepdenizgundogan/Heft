import type { WordSense } from '@/data';

import type { Token } from './parseText';
import { isVerbPart } from './verbParts';

const SHORT_FORMS = new Map([
  ['am', ['an', 'dative']], ['ans', ['an', 'accusative']], ['beim', ['bei', 'dative']],
  ['im', ['in', 'dative']], ['ins', ['in', 'accusative']], ['vom', ['von', 'dative']],
  ['zum', ['zu', 'dative']], ['zur', ['zu', 'dative']],
]);
/** "darauf" and "worauf" */
const WITH_DA = /^(?:da|wo)r?(an|auf|aus|bei|durch|für|gegen|in|mit|nach|über|um|unter|von|vor|zu|zwischen)$/;
/** After a preposition these words can't be in this case. */
const NEVER: Record<string, RegExp> = {
  accusative: /^(der|dem|\p{L}*(ein|kein|mein|dein|sein|ihr|uns|eu|dies|jed)e[mr]|mir|dir|ihm|ihnen)$/u,
  dative: /^(das|die|mich|dich|ihn|\p{L}*(ein|kein|mein|dein|sein|ihr|unser|eur|dies|jed)e)$/u,
};
const SUBJECTS = new Map([['mich', 'ich'], ['mir', 'ich'], ['dich', 'du'], ['dir', 'du'], ['uns', 'wir'], ['euch', 'ihr']]);
/** After these, "während" means "while". */
const NOT_AFTER_ONE = /^(ich|du|er|es|man|wir)$/;

/** "an" for "an" and "am". */
export const fullForm = (word: string): string => SHORT_FORMS.get(word.toLowerCase())?.[0] ?? word.toLowerCase();

const wordAfter = (tokens: Token[], at: number): string =>
  tokens.slice(at + 1).find((token) => token.isWord)?.text.toLowerCase() ?? '';

/** For a word that may be one: whether it is one here. */
export const isPreposition = (tokens: Token[], at: number): boolean =>
  !isVerbPart(tokens, at) && !NOT_AFTER_ONE.test(wordAfter(tokens, at));

/** The rule of this meaning that the preposition at `at` follows, such as "an + accusative". */
export function ruleAt(sense: WordSense, tokens: Token[], at: number): string | null {
  if (isVerbPart(tokens, at)) return null;
  const word = tokens[at]!.text.toLowerCase();
  const next = wordAfter(tokens, at);
  const [, withDa] = WITH_DA.exec(word) ?? [];
  const shortCase = SHORT_FORMS.get(word)?.[1];
  const follows = (rule: string) => {
    const [wanted, wantedCase] = rule.split(' + ');
    if (!wantedCase || wanted !== (withDa ?? fullForm(word))) return false;
    if (shortCase) return shortCase === wantedCase;
    return withDa !== undefined || !NEVER[wantedCase]?.test(next);
  };
  return sense.grammar?.find(follows) ?? null;
}

/** Where the other words of the clause around `index` are, the nearest first. */
export function clauseAround(tokens: Token[], index: number): number[] {
  const isBreak = (token: Token) => !token.isWord && /[,;:.!?–—]/.test(token.text);
  const start = tokens.findLastIndex((token, at) => at < index && isBreak(token)) + 1;
  const after = tokens.findIndex((token, at) => at > index && isBreak(token));
  const end = after === -1 ? tokens.length : after;
  return tokens
    .map((_, at) => at)
    .filter((at) => at >= start && at < end && at !== index && tokens[at]!.isWord)
    .sort((a, b) => Math.abs(a - index) - Math.abs(b - index));
}

/** Whether the subject does it to itself around `index`: "ich … mich", but not "das … mich". */
export function reflexiveIn(tokens: Token[], index: number): boolean {
  const words = clauseAround(tokens, index).map((at) => tokens[at]!.text.toLowerCase());
  return words.some((word) => word === 'sich' || words.includes(SUBJECTS.get(word) ?? ''));
}
