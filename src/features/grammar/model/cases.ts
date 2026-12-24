/** Words that need a case, and pronouns that point to something. */
import { isNoun, isSmall, joined, type Clause, type Word } from './clauses';
import type { Finding, Topic } from './topics';
import { withZu } from './verbs';

const DATIVE = /^(mit|nach|bei|von|zu|aus|seit|außer|gegenüber|beim|vom|zum|zur)$/;
const ACCUSATIVE = /^(für|durch|gegen|ohne|um)$/;
const TWO_WAY = /^(in|an|auf|über|unter|vor|hinter|neben|zwischen|im|am|ins|ans)$/;
const GENITIVE = /^(wegen|trotz|während|statt)$/;
const HAS_ARTICLE = /^(beim|vom|zum|zur|im|am|ins|ans)$/;

const OWN = '(?:k?ein|mein|dein|sein|ihr|unser|eur|dies|jed|jen|welch)';
const IS_DATIVE = new RegExp(`^(?:dem|der|${OWN}e[mr])$`);
const IS_ACCUSATIVE = new RegExp(`^(?:das|die|einen|${OWN}e?)$`);
const IS_GENITIVE = /^(?:des|(?:k?ein|mein|dein|sein|ihr|unser|eur)es)$/;
const MAY_BE_BOTH = new RegExp(`^(?:den|${OWN}en)$`);

const IS_ARTICLE = new RegExp(`^(?:d(?:er|ie|as|en|em|es)|alle[nmrs]?|${OWN}(?:e[nmrs]?)?)$`);

/** From a preposition or an article to its noun: "in der kleinen Küche". */
function phrase(words: Word[], at: number, hasArticle: boolean): { article: Word | undefined; noun: Word; all: Word } | null {
  const start = hasArticle ? at : at + 1;
  const end = words.findIndex((word, index) => index > start && isNoun(word));
  const between = words.slice(start + 1, end);
  if (end === -1 || end - start > 3 || !between.every(isAdjective)) return null;
  // "in einer Londoner Vorstadt"
  const next = words[end + 1];
  const last = /er$/.test(words[end]!.lower) && next?.gap === ' ' && isNoun(next) ? end + 1 : end;
  return { article: words[start], noun: words[last]!, all: joined(words.slice(at, last + 1)) };
}

const isAdjective = (word: Word) => isSmall(word) && /e[nmrs]?$/.test(word.lower) && !IS_ARTICLE.test(word.lower);

/** "ab und zu", "nach wie vor", "von Anfang an" and "was für ein" */
function isFixed(words: Word[], at: number): boolean {
  const [two, one] = [words[at - 2]?.lower, words[at - 1]?.lower];
  return one === 'und' || one === 'was' || (two === 'nach' && one === 'wie') || (two === 'von' && words[at]!.lower === 'an');
}

function prepositionAt({ words, afterComma }: Clause, at: number): Finding | null {
  const word = words[at]!;
  if (word.isPart || isFixed(words, at)) return null;
  const own = HAS_ARTICLE.test(word.lower);
  const found = phrase(words, at, own);
  if (!found?.article) return null;
  const { noun, all } = found;
  // "am liebsten Kuchen"
  if (word.lower === 'am' && /sten$/.test(words[at + 1]!.lower)) return null;
  const article = found.article.lower;
  // "die Stadt, in die Touristen fahren" and "während der Mann arbeitet"
  if (at === 0 && afterComma && !own && /^d(er|ie|as|en|em)$/.test(article)) return null;
  const is = (topic: Topic): Finding => ({ topic, words: [all] });
  if (GENITIVE.test(word.lower)) return IS_GENITIVE.test(article) || article === 'der' ? is('genitive') : null;
  // Many in the dative end with "n" or "s", so any other noun is one thing in the accusative.
  const isOne = !/[ns]$|^\p{Lu}+$/u.test(noun.text);
  if (DATIVE.test(word.lower)) return own || IS_DATIVE.test(article) || MAY_BE_BOTH.test(article) ? is('dativePreposition') : null;
  if (ACCUSATIVE.test(word.lower)) return IS_ACCUSATIVE.test(article) || MAY_BE_BOTH.test(article) ? is('accusativePreposition') : null;
  if (!TWO_WAY.test(word.lower)) return null;
  if (/^(im|am)$/.test(article) || IS_DATIVE.test(article)) return is('twoWayDative');
  if (/^(ins|ans)$/.test(article) || IS_ACCUSATIVE.test(article) || (MAY_BE_BOTH.test(article) && isOne)) return is('twoWayAccusative');
  return null;
}

function genitiveAt(words: Word[], at: number): Finding | null {
  if (!IS_GENITIVE.test(words[at]!.lower) || GENITIVE.test(words[at - 1]?.lower ?? '')) return null;
  const found = phrase(words, at, true);
  return found && /s$/.test(found.noun.lower) ? { topic: 'genitive', words: [found.all] } : null;
}

const SAME = new Map([['mich', 'ich'], ['mir', 'ich'], ['dich', 'du'], ['dir', 'du'], ['uns', 'wir']]);
const isPreposition = (word: Word | undefined) =>
  word !== undefined && [DATIVE, ACCUSATIVE, TWO_WAY].some((all) => all.test(word.lower));
const isSubject = ({ lower }: Word) => /^(ich|du|er|es|wir|man)$/.test(lower);
/** "ich … mich". In "Ich sah ihn bevor er mich sah" there is another subject. */
const isReflexive = (words: Word[]) => ({ lower }: Word, at: number) =>
  lower === 'sich' ||
  (SAME.has(lower) &&
    !isPreposition(words[at - 1]) &&
    words.filter(isSubject).map((word) => word.lower).join() === SAME.get(lower) &&
    !words.slice(words.findIndex(isSubject), at).some((word) => word.lower === 'und'));

/** "darauf" and "worauf". "darum" and "dabei" often mean something else. */
const DA_WORD = /^(da|wo)r?(an|auf|aus|durch|für|gegen|in|mit|nach|über|unter|von|vor|zu)$/;

export function casesIn(clause: Clause): Finding[] {
  const { words } = clause;
  const own = words.find(isReflexive(words));
  const isUmZu = words[0]!.lower === 'um' && withZu(words).length > 0;
  return [
    ...words.flatMap((_, at) => (isUmZu && at === 0 ? [] : (prepositionAt(clause, at) ?? genitiveAt(words, at) ?? []))),
    ...(own ? [{ topic: 'reflexive' as const, words: [own] }] : []),
    ...words.filter(({ lower }) => DA_WORD.test(lower)).map((word) => ({ topic: 'daWord' as const, words: [word] })),
  ];
}
