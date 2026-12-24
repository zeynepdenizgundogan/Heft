import { detailsOf, entryWithMeaning } from './details';
import { createSavedWord, findSaved, isSaved } from './savedWord';

const draft = { word: ' der  Zug ', meaning: ' train ', sentence: 'Der Zug war voll.', textId: 't' };

describe('createSavedWord', () => {
  it('cleans up spaces and records the time', () => {
    expect(createSavedWord(draft, 1000)).toMatchObject({
      word: 'der Zug', meaning: 'train', sentence: 'Der Zug war voll.', textId: 't', createdAt: 1000,
    });
  });

  it('gives each word its own id, even within one millisecond', () => {
    expect(createSavedWord(draft, 1000).id).not.toBe(createSavedWord(draft, 1000).id);
  });
});

describe('findSaved', () => {
  it('finds the word with the same meaning, to change its notes', () => {
    const [entry] = [createSavedWord(draft, 1000)];
    expect(findSaved([entry], { word: 'der Zug', meaning: 'train ' })).toBe(entry);
    expect(findSaved([entry], { word: 'der Zug', meaning: 'move' })).toBeUndefined();
  });
});

describe('detailsOf', () => {
  const senses = ['a', 'b', 'c', 'his'].map((meaning) => ({ meaning }));
  const dictionary = { sein: [{ kind: 'verb', senses: [{ meaning: 'to be' }] }, { kind: 'determiner', senses }], Zug: [{ kind: 'noun', senses }] };

  it('finds a word with its article, and shows three meanings', () => {
    expect(detailsOf({ word: 'der Zug', meaning: '' }, dictionary)).toEqual({ kind: 'noun', senses: senses.slice(0, 3) });
    expect(detailsOf({ word: 'der Bus', meaning: '' }, dictionary)).toBeNull();
  });

  it('compares all parts of the meaning, but only whole words', () => {
    const of = (meaning: string, ...others: string[]) =>
      entryWithMeaning([{ kind: 'verb', senses: others.map((other) => ({ meaning: other })) }], meaning)?.kind;
    expect(of('Used to indicate something. See es gibt; to give; to hand', 'to give (a present)')).toBe('verb');
    expect(of('I; me', 'I (first person)')).toBe('verb');
    expect(of('all; inflection of all', 'to call')).toBeUndefined();
    expect(of('a, an; accusative of ein', 'to unite')).toBeUndefined();
    // The kind is certain here, even when the words are others.
    expect(of('to set; to put', 'to place')).toBe('verb');
  });

  it('takes the kind of word that has the saved meaning', () => {
    expect(detailsOf({ word: 'sein', meaning: 'his; its' }, dictionary)?.kind).toBe('determiner');
  });
});

describe('isSaved', () => {
  const saved = [createSavedWord(draft, 1000)];

  it('compares the cleaned-up word and meaning', () => {
    expect(isSaved(saved, { word: 'der Zug ', meaning: 'train' })).toBe(true);
    expect(isSaved(saved, { word: 'der Zug', meaning: 'move (in chess)' })).toBe(false);
    expect(isSaved(saved, { word: 'zug', meaning: 'train' })).toBe(false);
    expect(isSaved(saved, { word: 'der Zug', meaning: 'train', notes: ' ' })).toBe(true);
    expect(isSaved(saved, { word: 'der Zug', meaning: 'train', notes: 'ab + dative' })).toBe(false);
  });

  it('notices a new color in the text', () => {
    const [start, end] = [{ part: 0, offset: 0 }, { part: 0, offset: 3 }];
    const marks = [{ textId: 't', color: 'red' as const, start, end }];
    const colored = [createSavedWord({ ...draft, marks }, 1000)];
    expect(isSaved(colored, { word: 'der Zug', meaning: 'train', marks })).toBe(true);
    expect(isSaved(colored, { word: 'der Zug', meaning: 'train' })).toBe(false);
    expect(isSaved(saved, { word: 'der Zug', meaning: 'train', marks })).toBe(false);
  });
});
