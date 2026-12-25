/** Verbs that stand in two places, and tenses. */
import { endsAt, isNoun, type Clause, type Word } from './clauses';
import type { Finding, Topic } from './topics';
import {
  goesWithSein, isCould, isHaben, isHaette, isHatte, isInfinitive, isModal, isPast, isSein, isWaere, isWar, isWird, isWuerde,
  isJoinedZu, isWurde, mayBeFinite, participle,
} from './verbForms';

/** In which places the verbs of a tense may stand: "hat … gesehen" and "gesehen hat". */
function placesOf(words: Word[], isFirst: (word: Word) => boolean, isSecond: (word: Word) => boolean): [Word, Word] | null {
  for (const [index, word] of words.entries()) {
    // "nichts zu verraten" and "anzurufen" belong to another verb.
    if (!isSecond(word) || words[index - 1]?.lower === 'zu' || isJoinedZu(word)) continue;
    const next = words[index + 1];
    if (next && isFirst(next) && endsAt(words, index + 1)) return [word, next];
    const first = words.slice(0, index).findLast(isFirst);
    if (first && endsAt(words, index)) return [first, word];
  }
  return null;
}

const isDone = (word: Word) => participle(word) !== null;
const isSurelyDone = (word: Word) => participle(word) === 'yes';
const isSurelyInfinitive = (word: Word) => isInfinitive(word) && participle(word) === null;

const isModalAt = (words: Word[], at: number) => words[at] !== undefined && isModal(words[at]) && endsAt(words, at);

/** The tense with a helping verb. */
function tenseIn(words: Word[]): Finding | null {
  // "geändert werden sollen"
  const werden = words.findIndex(({ lower }, at) => lower === 'werden' && at > 0 && isModalAt(words, at + 1));
  if (werden > 0) return isDone(words[werden - 1]!) ? found('passive', words[werden - 1]!, words[werden]!) : null;
  const worden = words.find(({ lower }) => lower === 'worden');
  if (worden) {
    const pair = placesOf(words, (word) => isSein(word) || isWar(word), (word) => word === worden);
    const done = words[words.indexOf(worden) - 1];
    if (pair && done && isDone(done)) {
      const [first, second] = pair;
      return first === worden ? found('passive', done, worden, second) : found('passive', first, done, worden);
    }
    return null;
  }
  const kinds: [Topic, (word: Word) => boolean, (word: Word) => boolean][] = [
    ['would', isWuerde, isInfinitive],
    ['would', isHaette, isDone],
    ['would', isWaere, (word) => isDone(word) && goesWithSein(word)],
    ['would', isCould, isInfinitive],
    ['passive', isWurde, isDone],
    ['passive', isWird, isSurelyDone],
    ['perfect', isHaben, isDone],
    ['perfect', isSein, (word) => isDone(word) && goesWithSein(word)],
    ['pastPerfect', isHatte, isDone],
    ['pastPerfect', isWar, (word) => isDone(word) && goesWithSein(word)],
    ['future', isWird, isSurelyInfinitive],
  ];
  for (const [topic, isFirst, isSecond] of kinds) {
    const pair = placesOf(words, isFirst, isSecond);
    // "Er muss das gesagt haben" is about now.
    if (pair && /^(haben|sein)$/.test(pair[1].lower) && words.some((word) => isModal(word) || isWird(word))) return null;
    if (pair) return found(topic, ...pair);
  }
  const alone = words.find((word) => isWaere(word) || isHaette(word));
  return alone ? found('would', alone) : null;
}

export function verbsIn({ words }: Clause): Finding[] {
  const shouldHave = shouldHaveIn(words);
  const tense = shouldHave ?? tenseIn(words);
  const modal = shouldHave || isModalAnInfinitive(words) ? null : placesOf(words, isModal, isInfinitive);
  const usedBy = tense?.words ?? [];
  const past = words.find((word) => isPast(word) && !usedBy.includes(word));
  const separable = separableIn(words);
  return [
    ...(tense ? [tense] : []),
    ...(modal ? [found('modal', ...modal)] : []),
    ...(past ? [found('simplePast', past)] : []),
    ...(separable ? [separable] : []),
    ...withZu(words),
  ];
}

/** "kommen können", where another verb goes with the subject: "Er wird morgen kommen können." */
const isModalAnInfinitive = (words: Word[]): boolean =>
  /^(können|müssen|dürfen|sollen|wollen|mögen)$/.test(words.at(-1)!.lower) &&
  isInfinitive(words.at(-2)) &&
  words.some((word) => [isHaben, isHatte, isHaette, isWird, isWuerde].some((is) => is(word)));

/** "hätte … anrufen sollen" */
function shouldHaveIn(words: Word[]): Finding | null {
  const first = words.find(isHaette);
  return first && isModalAnInfinitive(words) ? found('shouldHave', first, ...words.slice(-2)) : null;
}

const OPENERS = new Set(['um', 'ohne', 'statt', 'anstatt']);

/** "rufe … an", or only "an" if more than one word may be its verb. */
function separableIn(words: Word[]): Finding | null {
  const index = words.findIndex((word) => word.isPart);
  if (index < 1 || words.some((word) => isSein(word) || isWar(word))) return null;
  // "diesen großen Hammer"
  const isAdjective = (at: number) =>
    words[at]!.lower === 'einigen' ||
    /^((d|dies|k?ein|mein|dein|sein|ihr)e[nrms]|im|am|vom|zum|zur|beim)$/.test(words[at - 1]?.lower ?? '');
  const verbs = words.slice(0, index).filter((word, at) => mayBeFinite(word) && !isAdjective(at));
  return found('separable', ...(verbs.length === 1 ? verbs : []), words[index]!);
}

/** "zu öffnen", "anzurufen" and "um … zu …" */
export function withZu(words: Word[]): Finding[] {
  const index = words.findIndex(
    (word, at) =>
      (word.lower === 'zu' && isInfinitive(words[at + 1]) && isZuEnd(words, at + 1)) ||
      (isJoinedZu(word) && isZuEnd(words, at)),
  );
  if (index === -1) return [];
  const verb = words[index]!.lower === 'zu' ? words.slice(index, index + 2) : [words[index]!];
  const opener = words[0]!;
  return OPENERS.has(opener.lower) && index > 0 ? [found('umZu', opener, ...verb)] : [found('zuInfinitive', ...verb)];
}

/** "zu haben scheint" goes on with one more verb, and "zu neuen Fragen" has none. */
const isZuEnd = (words: Word[], index: number) =>
  endsAt(words, index) || (endsAt(words, index + 1) && !isNoun(words[index + 1]!));

const found = (topic: Topic, ...words: Word[]): Finding => ({ topic, words });
