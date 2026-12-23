import type { Glossary } from '@/data';

/** Prefers the exact spelling, because "Morgen" and "morgen" are different words. */
export function lookUp(word: string, glossary: Glossary): Glossary[string] | null {
  const lower = word.toLowerCase();
  const capitalized = lower.charAt(0).toUpperCase() + lower.slice(1);
  const key = [word, lower, capitalized].find((form) => Object.hasOwn(glossary, form));
  return key === undefined ? null : (glossary[key] ?? null);
}
