import type { Glossary } from '@/data';
import { startsWithTo } from '@/features/words';

import { breakBetween, endsClause } from './clauses';
import { lookUp } from './lookUp';
import type { Token } from './parseText';

/** Parts of separable verbs. Which verbs they make is for the dictionary to say. */
const PARTS = new Set(
  (
    'ab an auf aus bei daran davon dazu durch ein empor entgegen fern fest fort heim her herab heran herauf heraus ' +
    'herbei herein herum herunter hervor hin hinab hinauf hinaus hinein hinter hinunter hinweg hinzu hoch kennen los ' +
    'mit nach nieder ran rauf raus rein rüber rum runter statt teil über um unter vor voran voraus vorbei weg weiter ' +
    'wieder zu zurecht zurück zusammen'
  ).split(' '),
);
/** Their English does not start with "to". */
const HELPING = new Set('sein haben werden können müssen dürfen sollen wollen mögen'.split(' '));

/** The base form of each token that is a verb, and null for the others. */
export function verbsIn(tokens: Token[], glossary: Glossary): (string | null)[] {
  return tokens.map((token) => {
    const entry = token.isWord && token.text.toLowerCase() !== 'bitte' && lookUp(token.text, glossary);
    if (!entry || !/^\p{Ll}+n$/u.test(entry.word)) return null;
    return HELPING.has(entry.word) || startsWithTo(entry.meaning) ? entry.word : null;
  });
}

/** Whether the token is a part that stands at the end of its clause: "an" in "Ich rufe dich an." */
export function isVerbPart(tokens: Token[], index: number): boolean {
  const word = (at: number) => tokens[at]?.text ?? '';
  const isPart = (at: number) => PARTS.has(word(at));
  if (!isPart(index)) return false;
  // "ab und zu", "hin und wieder"
  if (word(index + 2) === 'und' && isPart(index + 4)) return false;
  if (word(index - 2) === 'und' && isPart(index - 4)) return false;
  if (endsClause(tokens, index)) return true;
  // "aus wie", and "an zu regnen"
  return /^(als|wie)$/.test(word(index + 2)) || (word(index + 2) === 'zu' && /^\p{Ll}+n$/u.test(word(index + 4)));
}

export interface SplitVerb {
  /** Where its two parts are. */
  verb: number;
  part: number;
  /** "anrufen" */
  whole: string;
}

/** All separable verbs that the parts in the sentence could make, for each part the nearest first. */
export function possibleSplitVerbs(tokens: Token[], verbs: (string | null)[]): SplitVerb[] {
  return tokens.flatMap((token, part) => {
    if (!isVerbPart(tokens, part)) return [];
    const found: SplitVerb[] = [];
    for (let verb = part - 1; verb >= 0; verb--) {
      const nearest = found[0];
      // Another verb comes first, so the part belongs to that clause.
      if (nearest && breakBetween(tokens, verb, nearest.verb)) break;
      // A verb at the end of a clause has all its parts.
      if (verbs[verb] && !endsClause(tokens, verb)) found.push({ verb, part, whole: token.text + verbs[verb] });
    }
    return found;
  });
}
