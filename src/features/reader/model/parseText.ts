import { WORD } from '@/shared/lib/word';

export interface Token {
  text: string;
  /** False for spaces, punctuation and numbers. */
  isWord: boolean;
  /** Position of the token's sentence within its paragraph. */
  sentence: number;
}

export type Paragraph = Token[];

/** Closing punctuation, then a space, then something that can start a sentence. */
const SENTENCE_END = /[.!?…]+["“”»«’)]*\s+(?=["„“»«(]*\p{Lu})/gu;
/** Before a dot these are abbreviations or dates: "z. B.", "3. Mai", "Dr. Braun". */
const NO_SENTENCE_END = /(?:^|[^\p{L}\p{N}])(?:\p{L}|\p{N}{1,2}|Dr|Prof|Nr|bzw|ca)$/u;

function splitSentences(paragraph: string): string[] {
  const sentences: string[] = [];
  let start = 0;
  for (const match of paragraph.matchAll(SENTENCE_END)) {
    const isDot = match[0].startsWith('.');
    if (isDot && NO_SENTENCE_END.test(paragraph.slice(start, match.index))) continue;
    const end = match.index + match[0].length;
    sentences.push(paragraph.slice(start, end));
    start = end;
  }
  return [...sentences, paragraph.slice(start)];
}

export function tokenize(text: string, sentence = 0): Token[] {
  const tokens: Token[] = [];
  let position = 0;
  for (const match of text.matchAll(WORD)) {
    if (match.index > position) {
      tokens.push({ text: text.slice(position, match.index), isWord: false, sentence });
    }
    tokens.push({ text: match[0], isWord: true, sentence });
    position = match.index + match[0].length;
  }
  if (position < text.length) {
    tokens.push({ text: text.slice(position), isWord: false, sentence });
  }
  return tokens;
}

/** Splits a text into paragraphs of tappable words and the characters between them. */
export function parseText(body: string): Paragraph[] {
  return body
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph !== '')
    .map((paragraph) => splitSentences(paragraph).flatMap(tokenize));
}

export const plainText = (paragraph: Paragraph): string => paragraph.map(({ text }) => text).join('');

/** How many characters of the paragraph come before each token. */
export function startsOf(paragraph: Paragraph): number[] {
  let start = 0;
  return paragraph.map(({ text }) => (start += text.length) - text.length);
}

/** The tokens of the sentence that contains the token at `index`, without spaces at the end. */
export function sentenceAt(paragraph: Paragraph, index: number): Token[] {
  const sentence = paragraph[index]?.sentence;
  const tokens = paragraph.filter((token) => token.sentence === sentence);
  return tokens.map((token, i) =>
    i === tokens.length - 1 ? { ...token, text: token.text.trimEnd() } : token,
  );
}
