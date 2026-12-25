/** Where the verb of a clause stands. */
import { endsAt, isNoun, joined, type Clause, type Word } from './clauses';
import type { Finding } from './topics';
import { isHelping, isInfinitive, isJoinedZu, isPast, mayBeFinite, participle } from './verbForms';

const CONJUNCTIONS = new Set(
  'weil dass ob obwohl wenn als nachdem bevor ehe während bis seit seitdem damit sobald solange falls sodass indem da'.split(' '),
);
const ASKING = new Set('wer wen wem was wo wohin woher wann warum wieso weshalb wie welche welcher welches welchen'.split(' '));
const RELATIVE = new Set('der die das den dem deren dessen denen'.split(' '));
const PREPOSITIONS = new Set(
  'mit nach bei von zu aus seit für durch gegen ohne um in an auf über unter vor hinter neben zwischen'.split(' '),
);
const SUBJECTS = new Set('ich du er es wir man'.split(' '));
/** Before a verb and "es", only these are surely not the subject: "Heute regnet es", but "Tom kann es". */
const NO_SUBJECT = new Set(
  'heute morgen gestern hier dort draußen drinnen überall jetzt dann bald manchmal oft hoffentlich vielleicht leider so'.split(' '),
);

/** The verb at the end of a clause, if the word after its opener is not a verb. */
function lastVerb(words: Word[], from: number): Word | null {
  const first = words[from];
  if (!first || isHelping(first)) return null;
  const at = words.findIndex((word, index) => index > from && endsAt(words, index) && mayBeFinite(word));
  const verb = words[at];
  // "weil sie breit und leer war": before "und", the form alone does not say enough.
  if (at !== words.length - 1 && verb && !isHelping(verb) && !isPast(verb)) return null;
  if (!verb || isJoinedZu(verb) || (words[at - 1]!.lower === 'zu' && isInfinitive(verb))) return null;
  // "Bis jetzt hat er nichts gesagt" has its verb in second place.
  return words.slice(from, at - 1).some((word) => isHelping(word) || isPast(word)) ? null : verb;
}

function relativeIn(clause: Clause, before: Clause | undefined): Finding | null {
  const { words, afterComma } = clause;
  const last = before?.words.at(-1);
  if (!afterComma || !last || !isNoun(last)) return null;
  const at = PREPOSITIONS.has(words[0]!.lower) ? 1 : 0;
  const pronoun = words[at];
  const next = words[at + 1];
  if (!pronoun || !next || !RELATIVE.has(pronoun.lower)) return null;
  // "die Frau liest" is another main clause.
  const isArticle = isNoun(next) || (words[at + 2] && isNoun(words[at + 2]!) && /e[nmrs]?$/.test(next.lower));
  if (isArticle && !/^de(ren|ssen)$/.test(pronoun.lower)) return null;
  const verb = lastVerb(words, at + 1);
  return verb && { topic: 'relative', words: [joined(words.slice(0, at + 1)), verb] };
}

function subordinateIn({ words }: Clause): Finding | null {
  const isTime = /^(seit|bis)$/.test(words[0]!.lower) && /^(wann|auf|zu|zum|zur|in|an)$/.test(words[1]?.lower ?? '');
  const opener = words[0]!.lower === 'als' && words[1]?.lower === 'ob' ? words.slice(0, 2) : words.slice(0, 1);
  const verb = CONJUNCTIONS.has(words[0]!.lower) && !isTime ? lastVerb(words, opener.length) : null;
  // "als Pirat verkleidet"
  if (!verb || (words[0]!.lower === 'als' && participle(verb) === 'yes')) return null;
  return { topic: 'subordinate', words: [joined(opener), verb] };
}

/** "Morgen fahre ich": something else is first, so the subject comes after the verb. */
function verbSecondIn({ words, isQuestion, afterComma }: Clause): Finding | null {
  const at = words.findIndex(({ lower }) => SUBJECTS.has(lower));
  const verb = words[at - 1];
  if (isQuestion || afterComma || at < 2 || !verb || !mayBeFinite(verb)) return null;
  const first = words.slice(0, at - 1);
  const opener = first[0]!.lower;
  if (words[at]!.lower === 'es' && !NO_SUBJECT.has(opener) && !PREPOSITIONS.has(opener)) return null;
  if (CONJUNCTIONS.has(opener) || ASKING.has(opener) || first.some(isHelping)) return null;
  return { topic: 'verbSecond', words: [joined(first), verb, words[at]!] };
}

export const orderIn = (clause: Clause, before: Clause | undefined): Finding[] =>
  [relativeIn(clause, before), subordinateIn(clause), verbSecondIn(clause)].filter((one) => one !== null);
