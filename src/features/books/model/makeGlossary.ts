import type { BookPart, Glossary, WordForms } from '@/data';
import { parseText } from '@/features/reader';

import { textOf } from './textOf';

export const textsOf = (parts: BookPart[]): string[] => parts.map(textOf).filter(Boolean);

/** The base form and short meaning of the words of a book, as the podcast helper makes it for an episode. */
export function makeGlossary(texts: string[], { words, forms }: WordForms): Glossary {
  const openers: Glossary = {};
  const others: Glossary = {};
  for (const tokens of texts.flatMap(parseText)) {
    let sentence = -1;
    for (const token of tokens) {
      if (!token.isWord) continue;
      const opens = token.sentence !== sentence;
      sentence = token.sentence;
      const known = opens ? openers : others;
      if (Object.hasOwn(known, token.text)) continue;
      const small = token.text.toLowerCase();
      if (!Object.hasOwn(forms, small)) continue;
      const places = [forms[small]!].flat();
      // Inside a sentence a capital means a noun.
      const entry = words[(!opens && token.text[0] !== small[0] ? places[1] : undefined) ?? places[0]!];
      if (entry) known[token.text] = { word: entry[0], meaning: entry[1] };
    }
  }
  return { ...openers, ...others };
}
