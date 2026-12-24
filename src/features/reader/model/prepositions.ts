import type { WordSense } from '@/data';

import { goesOn } from './clauses';
import type { Token } from './parseText';
import { isVerbPart } from './verbs';

const SHORT_FORMS = new Map([
  ['am', ['an', 'dative']], ['ans', ['an', 'accusative']], ['beim', ['bei', 'dative']],
  ['im', ['in', 'dative']], ['ins', ['in', 'accusative']], ['vom', ['von', 'dative']],
  ['zum', ['zu', 'dative']], ['zur', ['zu', 'dative']],
]);
/** "darauf" and "worauf" */
const WITH_DA = /^(?:da|wo)r?(an|auf|aus|bei|durch|für|gegen|in|mit|nach|über|um|unter|von|vor|zu|zwischen)$/;
/** After a preposition these words can't be in this case. */
const NEVER: Record<string, RegExp> = {
  accusative: /^(der|dem|(ein|kein|mein|dein|sein|ihr|unser|eur|dies|jed)e[mr]|mir|dir|ihm|ihnen)$/,
  dative: /^(das|die|mich|dich|ihn|sie|(ein|kein|mein|dein|sein|ihr|unser|eur|dies|jed)e|einen)$/,
};
const SUBJECT = /^(ich|du|er|es|man|wir)$/;
const TIME =
  /^(\p{L}+tag|Mittwoch|Wochenende|Morgen|Mittag|Abend|Nacht|Tag|Woche|Monat|Jahr|Pause|Moment|Anfang|Ende|\p{L}+uar|März|April|Mai|Jun[io]|Jul[io]|August|\p{L}+ber|Frühling|Sommer|Herbst|Winter|Zeit)$/u;

/** "an" for "an" and "am". */
export const fullForm = (word: string): string => SHORT_FORMS.get(word.toLowerCase())?.[0] ?? word.toLowerCase();

const wordsAfter = (tokens: Token[], at: number): string[] =>
  tokens.slice(at + 1).filter((token) => token.isWord).map((token) => token.text);

/** For a word that may be one: whether it is one here. */
export const isPreposition = (tokens: Token[], at: number): boolean =>
  !isVerbPart(tokens, at) && goesOn(tokens, at) && !SUBJECT.test(wordsAfter(tokens, at)[0] ?? '');

/** The rule of this meaning that the preposition at `at` follows, such as "an + accusative". */
export function ruleAt(sense: WordSense, tokens: Token[], at: number): string | null {
  if (isVerbPart(tokens, at)) return null;
  const word = tokens[at]!.text.toLowerCase();
  const [next = '', ...later] = wordsAfter(tokens, at);
  const noun = [next, ...later.slice(0, 2)].find((one) => /^\p{Lu}/u.test(one)) ?? '';
  const [, withDa] = WITH_DA.exec(word) ?? [];
  const shortCase = SHORT_FORMS.get(word)?.[1];
  const follows = (rule: string) => {
    const [wanted, wantedCase] = rule.split(' + ');
    if (!wantedCase || wanted !== (withDa ?? fullForm(word))) return false;
    if (withDa) return true;
    // "am Montag" says when, whatever the verb is.
    if (wantedCase === 'dative' && TIME.test(noun)) return false;
    return shortCase ? shortCase === wantedCase : !NEVER[wantedCase]?.test(next.toLowerCase());
  };
  return sense.grammar?.find(follows) ?? null;
}
