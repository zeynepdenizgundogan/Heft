import type { Dictionary, DictionaryEntry, Glossary } from '@/data';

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
  spielen: verb(['to play']),
  zusammenspielen: verb(['to play together']),
  sehen: verb(['to see']),
  ansehen: verb(['to look at']),
  ausbitten: verb(['to request']),
  an: [
    { kind: 'adverb', senses: [{ meaning: 'onward' }] },
    { kind: 'preposition', senses: [{ meaning: 'on, at' }] },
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
const base = (word: string) => ({ word, meaning: `short meaning of ${word}` });
const GLOSSARY: Glossary = {
  rufe: base('rufen'), Rufst: base('rufen'), denke: base('denken'), freue: base('freuen'), freut: base('freuen'),
  kam: base('kommen'), fuhr: base('fahren'), sah: base('sehen'), Bahnhof: base('der Bahnhof'), an: base('an'),
  bitte: base('bitten'), sein: { word: 'sein', meaning: 'his; its' },
};

/** Taps the `count`th `word`, and answers only what was asked. */
function tap(sentence: string, word: string, count = 1) {
  const tokens = tokenize(sentence);
  const at = tokens.map(({ text }, index) => (text === word ? index : -1)).filter((index) => index >= 0)[count - 1]!;
  const asked = wordsToAsk(tokens, at, GLOSSARY);
  const found = Object.fromEntries(Object.entries(DICTIONARY).filter(([key]) => asked.includes(key)));
  return explain(tokens, at, GLOSSARY, found);
}

describe('separable verbs', () => {
  it('finds the whole verb from either part, in any place', () => {
    expect(tap('Ich rufe dich an.', 'rufe')?.word).toBe('anrufen');
    expect(tap('Ich rufe dich an.', 'an')?.word).toBe('anrufen');
    expect(tap('Rufst du mich morgen um 9 Uhr an, oder nicht?', 'Rufst')?.word).toBe('anrufen');
    expect(tap('Ich rufe dich an und komme dann.', 'rufe')?.word).toBe('anrufen');
  });

  it('does not take a preposition for a part of the verb', () => {
    expect(tap('Ich denke an dich.', 'denke')?.word).toBe('denken');
    expect(tap('Ich rufe an 3 Tagen.', 'rufe')?.word).toBe('rufen');
  });

  it('gives the part to the nearest verb', () => {
    expect(tap('Er kam am Montag und fuhr am Dienstag zurück.', 'kam')?.word).toBe('kommen');
    expect(tap('Er kam am Montag und fuhr am Dienstag zurück.', 'zurück')?.word).toBe('zurückfahren');
  });

  it('knows that a verb before a comma has all its parts', () => {
    expect(tap('Als er sie sah, hatte sie eine Mütze an.', 'sah')?.word).toBe('sehen');
  });

  it('does not take "please" for a verb', () => {
    expect(tap('Machen Sie bitte das Licht aus!', 'bitte')).toBeNull();
  });
});

describe('prepositions', () => {
  it('puts the meaning with the preposition of this sentence first', () => {
    expect(tap('Ich denke an dich.', 'denke')).toMatchObject({
      here: true, details: { senses: [{ meaning: 'to think' }, { meaning: 'to imagine' }] },
    });
    expect(tap('Ich freue mich auf den Sommer.', 'freue')?.details.senses[0]?.meaning).toBe('to look forward to');
    expect(tap('Ich freue mich darauf.', 'freue')?.details.senses[0]?.meaning).toBe('to look forward to');
  });

  it('does not mark a preposition with another case, or in another clause', () => {
    expect(tap('Ich denke an der Tür.', 'denke')?.here).toBe(false);
    expect(tap('Ich denke, an dich schreibt er.', 'denke')?.here).toBe(false);
  });

  it('tells reflexive meanings from others', () => {
    expect(tap('Ich freue mich.', 'freue')).toMatchObject({ here: false, details: { senses: [{ meaning: 'to be glad' }, {}, {}] } });
    expect(tap('Das freut mich.', 'freut')?.details.senses[0]?.meaning).toBe('to gladden');
  });

  it('explains a tapped preposition, and which verb needs it', () => {
    expect(tap('Ich denke an dich.', 'an')).toMatchObject({
      word: 'an',
      details: { kind: 'preposition', senses: [{ meaning: 'on, at' }], usedWith: 'denken an + accusative' },
    });
    expect(tap('Ich freue mich auf den Sommer.', 'auf')?.details.usedWith).toBe('sich freuen auf + accusative');
    expect(tap('Er ist an der Tür.', 'an')?.details.usedWith).toBeUndefined();
  });
});

it('keeps the article of a noun, and shows at most three meanings', () => {
  expect(tap('Er ist am Bahnhof.', 'Bahnhof')?.word).toBe('der Bahnhof');
  expect(tap('Ich freue mich.', 'freue')?.details.senses).toHaveLength(3);
});

it('picks the kind of word that the glossary means', () => {
  expect(tap('Er liebt sein Heft.', 'sein')?.details.kind).toBe('determiner');
});

it('knows that "while" is no preposition', () => {
  expect(tap('Während er schläft, lese ich.', 'Während')?.details.kind).toBe('conjunction');
  expect(tap('Während der Fahrt lese ich.', 'Während')?.details.kind).toBe('preposition');
});

it('explains the preposition inside a short form', () => {
  expect(tap('Er ist am Bahnhof.', 'am')).toMatchObject({ word: 'an', details: { kind: 'preposition' } });
});

it('finds words that the glossary does not have, and says when there is nothing', () => {
  expect(tap('Er hat Angst.', 'Angst')?.word).toBe('Angst');
  expect(tap('Er hat Xyz.', 'Xyz')).toBeNull();
});

it('never asks for more words than the server answers', () => {
  const tokens = tokenize(`${'wort '.repeat(80)}an`);
  expect(wordsToAsk(tokens, tokens.length - 1, {}).length).toBeLessThanOrEqual(40);
});
