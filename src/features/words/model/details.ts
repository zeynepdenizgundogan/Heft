import type { Dictionary, DictionaryEntry, SavedWord, WordDetails } from '@/data';
import { splitArticle } from '@/shared/lib/article';

export const MOST_MEANINGS = 3;

/** The kind of word that has this meaning. "sein" is both "to be" and "his". */
export function entryWithMeaning(entries: DictionaryEntry[], meaning: string) {
  const first = meaning.split(/[;,]/)[0]?.trim();
  return entries.find(({ senses }) => first && senses.some((sense) => sense.meaning.includes(first)));
}

/** Its form in the dictionary: "Bahnhof" for "der Bahnhof". */
export const dictionaryForm = (word: string): string => splitArticle(word).rest;

/** What to show about a word that was saved without details. Null when the dictionary has nothing. */
export function detailsOf(
  { word, meaning }: Pick<SavedWord, 'word' | 'meaning'>,
  dictionary: Dictionary,
): WordDetails | null {
  const form = dictionaryForm(word);
  const entries = Object.hasOwn(dictionary, form) ? dictionary[form]! : [];
  const entry = entryWithMeaning(entries, meaning) ?? entries[0];
  return entry ? { kind: entry.kind, senses: entry.senses.slice(0, MOST_MEANINGS) } : null;
}
