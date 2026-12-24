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
const JOINS = new Set(['und', 'oder', 'aber', 'sondern', 'denn']);

/** Whether the token before `index + 1` is the last word of its clause. A number goes on with it. */
export function endsClause(tokens: Token[], index: number): boolean {
  const after = tokens[index + 1]?.text.trim() ?? '';
  if (after !== '') return !/^\p{N}/u.test(after);
  return index + 2 >= tokens.length || JOINS.has(tokens[index + 2]!.text);
}

export const isVerbPart = (tokens: Token[], index: number): boolean =>
  PARTS.has(tokens[index]?.text ?? '') && endsClause(tokens, index);

export interface SplitVerb {
  /** Where its two parts are. */
  verb: number;
  part: number;
  /** "anrufen" */
  whole: string;
}

/**
 * All separable verbs that the parts in the sentence could make, for each part the nearest first.
 * `verbs` has the base form of each token that may be a verb.
 */
export function possibleSplitVerbs(tokens: Token[], verbs: (string | null)[]): SplitVerb[] {
  return tokens.flatMap((token, part) => {
    if (!isVerbPart(tokens, part)) return [];
    const before = verbs.slice(0, part).flatMap((base, verb) =>
      // A verb at the end of a clause has all its parts.
      base && !endsClause(tokens, verb) ? [{ verb, part, whole: token.text + base }] : [],
    );
    return before.reverse();
  });
}
