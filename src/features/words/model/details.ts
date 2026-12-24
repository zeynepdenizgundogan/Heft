import type { Dictionary, DictionaryEntry, SavedWord, WordDetails } from '@/data';
import { splitArticle } from '@/shared/lib/article';

export const MOST_MEANINGS = 3;

/** Only whole words match: "all" is not in "to call". */
const spaced = (text: string) => ` ${(text.toLowerCase().match(/[a-z]+/g) ?? []).join(' ')} `;

/** Only the English of a verb does. */
export const startsWithTo = (meaning: string): boolean => /(^|; )to /.test(meaning);

/** The kind of word that has this meaning, or a part of it. "sein" is both "to be" and "his". */
export function entryWithMeaning(entries: DictionaryEntry[], meaning: string): DictionaryEntry | undefined {
  // Later parts such as "a" and "an" are too short to say anything.
  const parts = meaning.split(/[;,.]/).map(spaced).filter((part, at) => part.length > (at === 0 ? 2 : 4));
  const has = (part: string) => entries.find(({ senses }) => senses.some((sense) => spaced(sense.meaning).includes(part)));
  return (
    parts.map(has).find((entry) => entry !== undefined) ??
    entries.find(({ kind }) => (kind === 'verb' && startsWithTo(meaning)) || kind === 'noun')
  );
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
