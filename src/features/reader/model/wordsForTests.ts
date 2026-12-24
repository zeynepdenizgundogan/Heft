/** A small dictionary and glossary, and a way to tap a word of any sentence. */
import type { Dictionary, DictionaryEntry, Glossary } from '@/data';

import { splitArticle } from '@/shared/lib/article';

import { tokenize } from './parseText';
import { explain, wordsToAsk } from './sentenceWords';

const verb = (...senses: [string, string[]?][]): DictionaryEntry[] => [
  { kind: 'verb', senses: senses.map(([meaning, grammar]) => ({ meaning, ...(grammar && { grammar }) })) },
];
const DICTIONARY: Dictionary = {
  rufen: verb(['to call out']),
  anrufen: verb(['to call, to ring', ['accusative']]),
  denken: verb(['to imagine', ['reflexive (dative)']], ['to think', ['an + accusative']]),
  freuen: verb(
    ['to gladden', ['accusative']],
    ['to be glad', ['reflexive', 'über + accusative']],
    ['to look forward to', ['reflexive', 'auf + accusative']],
    ['to be happy for someone', ['reflexive', 'für + accusative']],
  ),
  kommen: verb(['to come']),
  fahren: verb(['to drive']),
  zurückkommen: verb(['to come back']),
  zurückfahren: verb(['to drive back']),
  aussehen: verb(['to look, seem']),
  zurückgeben: verb(['to give back']),
  allein: [
    { kind: 'conjunction', senses: [{ meaning: 'only, but' }] },
    { kind: 'adjective', senses: [{ meaning: 'alone' }] },
  ],
  ankommen: verb(['to arrive']),
  abgehen: verb(['to leave']),
  gehen: verb(['to go']),
  anfangen: verb(['to begin']),
  haben: verb(['to have']),
  vorhaben: verb(['to plan']),
  vorgestern: [{ kind: 'adverb', senses: [{ meaning: 'the day before yesterday' }] }],
  erinnern: verb(['to remind', ['accusative', 'an + accusative']], ['to remember', ['reflexive', 'an + accusative']]),
  vorstellen: verb(['to introduce oneself', ['reflexive']], ['to introduce', ['accusative']], ['to imagine', ['reflexive (dative)', 'accusative']]),
  arbeiten: verb(['to work', ['an + dative']]),
  alle: [{ kind: 'adjective', senses: [{ meaning: 'finished; gone' }] }],
  spielen: verb(['to play']),
  warten: verb(['to wait', ['auf + accusative']]),
  aufwarten: verb(['to serve up']),
  zusammenspielen: verb(['to play together']),
  sehen: verb(['to see']),
  ansehen: verb(['to look at']),
  ausbitten: verb(['to request']),
  an: [
    { kind: 'adverb', senses: [{ meaning: 'onward' }] },
    { kind: 'preposition', senses: [{ meaning: 'on, at' }] },
  ],
  laut: [
    { kind: 'adjective', senses: [{ meaning: 'loud, noisy' }] },
    { kind: 'preposition', senses: [{ meaning: 'according to' }] },
  ],
  zu: [
    { kind: 'preposition', senses: [{ meaning: 'to' }] },
    { kind: 'particle', senses: [{ meaning: 'to (do)' }] },
    { kind: 'adverb', senses: [{ meaning: 'too' }] },
  ],
  um: [
    { kind: 'preposition', senses: [{ meaning: 'at, around' }] },
    { kind: 'conjunction', senses: [{ meaning: 'in order to' }] },
  ],
  während: [
    { kind: 'conjunction', senses: [{ meaning: 'while' }] },
    { kind: 'preposition', senses: [{ meaning: 'during' }] },
  ],
  auf: [{ kind: 'preposition', senses: [{ meaning: 'on' }] }],
  sein: [
    { kind: 'verb', senses: [{ meaning: 'to be' }] },
    { kind: 'determiner', senses: [{ meaning: 'his' }] },
  ],
  Bahnhof: [{ kind: 'noun', senses: [{ meaning: 'train station' }] }],
  Angst: [{ kind: 'noun', senses: [{ meaning: 'fear' }] }],
};
/** The glossary has the first meaning of the dictionary. */
const base = (word: string) => {
  const meaning = DICTIONARY[splitArticle(word).rest]?.[0]?.senses[0]?.meaning;
  return { word, meaning: meaning ?? `to ${word}` };
};
const GLOSSARY: Glossary = {
  rufe: base('rufen'), Rufst: base('rufen'), denke: base('denken'), freue: base('freuen'), freut: base('freuen'),
  kam: base('kommen'), fuhr: base('fahren'), sah: base('sehen'), Bahnhof: base('der Bahnhof'), an: base('an'),
  bitte: base('bitten'), wartet: base('warten'), warte: base('warten'), gehen: base('gehen'), sehen: base('sehen'),
  teuer: base('teuer'), meinem: base('mein'), laut: { word: 'laut', meaning: 'loud; noisy' }, zu: { word: 'zu', meaning: 'to' },
  um: { word: 'um', meaning: 'at; around' }, sein: { word: 'sein', meaning: 'his; its' }, schläft: base('schlafen'), regnen: base('regnen'),
  ist: { word: 'sein', meaning: 'to be' }, komme: base('kommen'), gehe: base('gehen'), fängt: base('fangen'), hattest: base('haben'),
  gestern: { word: 'gestern', meaning: 'yesterday' }, Erinnere: base('erinnern'), erinnern: base('erinnern'), stelle: base('stellen'),
  gebe: { word: 'geben', meaning: 'Used to indicate that something exists; to give' }, allein: { word: 'allein', meaning: 'alone' },
  arbeite: base('arbeiten'), einen: { word: 'ein', meaning: 'a, an' }, alle: { word: 'alle', meaning: 'all' }, sieht: base('sehen'),
};

/** Taps the `count`th `word`, and answers only what was asked. */
export function tap(sentence: string, word: string, count = 1) {
  const tokens = tokenize(sentence);
  const at = tokens.map(({ text }, index) => (text === word ? index : -1)).filter((index) => index >= 0)[count - 1]!;
  const asked = wordsToAsk(tokens, at, GLOSSARY);
  const found = Object.fromEntries(Object.entries(DICTIONARY).filter(([key]) => asked.includes(key)));
  return explain(tokens, at, GLOSSARY, found);
}
