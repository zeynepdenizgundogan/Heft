import { tokenize } from './parseText';
import { wordsToAsk } from './sentenceWords';
import { tap } from './wordsForTests';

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

  it('reads dates and times as a part of the clause', () => {
    expect(tap('Ich warte am 3. Mai auf dich.', 'warte')?.here).toBe(true);
    expect(tap('Ich warte um 9:30 Uhr auf dich.', 'warte')?.here).toBe(true);
  });

  it('knows the cases of every article', () => {
    expect(tap('Ich warte auf unser Essen.', 'warte')?.here).toBe(true);
    expect(tap('Ich warte auf unserer Terrasse.', 'warte')?.here).toBe(false);
    expect(tap('Ich warte auf eurem Balkon.', 'warte')?.here).toBe(false);
  });

  it('tells reflexive meanings from others', () => {
    expect(tap('Ich freue mich.', 'freue')).toMatchObject({ here: false, details: { senses: [{ meaning: 'to be glad' }, {}, {}] } });
    expect(tap('Das freut mich.', 'freut')?.details.senses[0]?.meaning).toBe('to gladden');
  });

  it('finds who does it to themselves without "I" or "you" in the clause', () => {
    const first = (sentence: string, word: string) => tap(sentence, word)?.details.senses[0]?.meaning;
    expect(first('Erinnere dich an den Urlaub!', 'Erinnere')).toBe('to remember');
    expect(first('Ich versuche, mich an den Namen zu erinnern.', 'erinnern')).toBe('to remember');
    expect(first('Ich versuche, dich an den Namen zu erinnern.', 'erinnern')).toBe('to remind');
  });

  it('tells "mich" from "mir"', () => {
    expect(tap('Ich stelle mir das vor.', 'stelle')?.details.senses[0]?.meaning).toBe('to imagine');
    expect(tap('Ich stelle mich vor.', 'stelle')?.details.senses[0]?.meaning).toBe('to introduce oneself');
  });

  it('does not take a time for what the verb needs', () => {
    expect(tap('Ich arbeite am Montag.', 'arbeite')?.here).toBe(false);
    expect(tap('Ich arbeite an einem Buch.', 'arbeite')?.here).toBe(true);
    expect(tap('Ich freue mich auf das Wochenende.', 'freue')?.here).toBe(true);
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

it('tells a preposition from other words with the same spelling', () => {
  const kind = (sentence: string, word: string) => tap(sentence, word)?.details.kind;
  expect(kind('Die Musik ist laut.', 'laut')).toBe('adjective');
  expect(kind('Er spricht laut und schnell.', 'laut')).toBe('adjective');
  expect(kind('Laut dem Bericht ist es so.', 'Laut')).toBe('preposition');
  expect(kind('Ich gehe zu meinem Arzt.', 'zu')).toBe('preposition');
  expect(kind('Ich fahre zu Peter.', 'zu')).toBe('preposition');
  expect(kind('Das ist zu teuer.', 'zu')).toBe('adverb');
  expect(kind('Ich habe Lust zu gehen.', 'zu')).toBe('particle');
  expect(kind('Ich komme, um Peter zu sehen.', 'um')).toBe('conjunction');
  expect(kind('Er hat Angst, allein zu sein.', 'allein')).toBe('adjective');
  expect(kind('Er scheint hier zu sein.', 'zu')).toBe('particle');
  expect(kind('Er kommt um acht Uhr.', 'um')).toBe('preposition');
});

it('knows that "while" is no preposition', () => {
  expect(tap('Während er schläft, lese ich.', 'Während')?.details.kind).toBe('conjunction');
  expect(tap('Während sie schläft, lese ich.', 'Während')?.details.kind).toBe('conjunction');
  expect(tap('Während der Mann schläft, lese ich.', 'Während')?.details.kind).toBe('conjunction');
  expect(tap('Während der Fahrt lese ich.', 'Während')?.details.kind).toBe('preposition');
});

it('explains the preposition inside a short form', () => {
  expect(tap('Er ist am Bahnhof.', 'am')).toMatchObject({ word: 'an', details: { kind: 'preposition' } });
});

it('finds words that the glossary does not have, and says when there is nothing', () => {
  expect(tap('Er hat Angst.', 'Angst')?.word).toBe('Angst');
  expect(tap('Er hat Xyz.', 'Xyz')).toBeNull();
});

it('says nothing when the dictionary has only another word with this spelling', () => {
  expect(tap('Alle sind da.', 'Alle')).toBeNull();
});

it('never asks for more words than the server answers', () => {
  const tokens = tokenize(`${'wort '.repeat(80)}an`);
  expect(wordsToAsk(tokens, tokens.length - 1, {}).length).toBeLessThanOrEqual(40);
});
