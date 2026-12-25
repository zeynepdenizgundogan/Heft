import { breakBetween, isVerbPart, tokenize, type Paragraph } from '@/features/reader';

export interface Word {
  /** Where it is in the text. */
  at: number;
  /** As it is written, and in small letters. */
  text: string;
  lower: string;
  /** Whether it is the part of a separable verb: "an" in "Ich rufe dich an." */
  isPart: boolean;
  /** Whether the text begins with it, so its capital says nothing. */
  opens: boolean;
  /** What stands between it and the word before: a space, or " 21. ". */
  gap: string;
}

export interface Clause {
  words: Word[];
  afterComma: boolean;
  isQuestion: boolean;
}

/** After these, another verb may follow in the same clause. */
const JOINS = new Set(['und', 'oder', 'aber', 'sondern', 'denn', 'doch']);

/** "davon" is a part in "Er lief davon", but mostly means "of it". "wieder" mostly means "again". */
const NEVER_PARTS = /^(da.*|wieder)$/;
const word = (tokens: Paragraph, index: number) => tokens[index]?.text;

/** The parts of a sentence between commas and other marks. */
export function clausesOf(text: string): Clause[] {
  const tokens = tokenize(text);
  const clauses: Clause[] = [];
  let last = -1;
  for (const [index, token] of tokens.entries()) {
    if (!token.isWord) continue;
    if (last === -1 || breakBetween(tokens, last, index)) {
      const afterComma = last !== -1 && textBetween(tokens, last, index).includes(',');
      clauses.push({ words: [], afterComma, isQuestion: asks(tokens, index) });
    }
    const isPart = isVerbPart(tokens, index) && !NEVER_PARTS.test(token.text) && word(tokens, index + 2) !== 'oder';
    const gap = textBetween(tokens, last, index);
    const opens = last === -1 || /[.!?:„“"»«]/.test(gap);
    clauses.at(-1)!.words.push({ at: index, text: token.text, lower: token.text.toLowerCase(), isPart, opens, gap });
    last = index;
  }
  return clauses;
}

const textBetween = (tokens: Paragraph, from: number, to: number) =>
  tokens.slice(from + 1, to).map(({ text }) => text).join('');

/** Whether the sentence of this token ends with a question mark. */
function asks(tokens: Paragraph, index: number): boolean {
  const end = tokens.slice(index).find(({ text, isWord }) => !isWord && /[.!?…]/.test(text));
  return end?.text.includes('?') ?? false;
}

/** Whether a verb at `index` may be the last word of what it belongs to. */
export const endsAt = (words: Word[], index: number): boolean =>
  index === words.length - 1 || (JOINS.has(words[index + 1]!.lower) && !isWithAdjective(words, index));

/** The words for "a", "no", "my", "this", without their ends. */
export const OWN = '(?:k?ein|mein|dein|sein|ihr|unser|eur|dies|jed|jen|welch)';
const IS_ARTICLE = new RegExp(`^(?:d(?:er|ie|as|en|em|es)|alle[nmrs]?|${OWN}(?:e[nmrs]?)?)$`);
const adjectiveEnd = ({ lower }: Word) => /e[nmrs]?$/.exec(lower)?.[0];
/** As far as its form can say it. */
export const isAdjective = (word: Word): boolean =>
  isSmall(word) && adjectiveEnd(word) !== undefined && !IS_ARTICLE.test(word.lower);

/** "die alten und neuen Bücher" */
const isWithAdjective = (words: Word[], index: number): boolean => {
  const [one, other, noun] = [words[index]!, words[index + 2], words[index + 3]];
  if (!other || !noun || !isNoun(noun) || words[index - 1]?.lower === 'zu') return false;
  return isAdjective(one) && isAdjective(other) && adjectiveEnd(one) === adjectiveEnd(other);
};

/** Several words that belong together, as one. */
export const joined = (words: Word[]): Word => {
  const text = words.map((word, index) => (index === 0 ? '' : word.gap.replace(/\s+/g, ' ')) + word.text).join('');
  return { ...words[0]!, text, lower: text.toLowerCase() };
};

export const isSmall = ({ text, lower }: Word): boolean => text === lower;
export const isNoun = ({ text }: Word): boolean => /^\p{Lu}/u.test(text);
