import { createSavedWord, isSaved } from './savedWord';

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

describe('isSaved', () => {
  const saved = [createSavedWord(draft, 1000)];

  it('compares the cleaned-up word and meaning', () => {
    expect(isSaved(saved, { word: 'der Zug ', meaning: 'train' })).toBe(true);
    expect(isSaved(saved, { word: 'der Zug', meaning: 'move (in chess)' })).toBe(false);
    expect(isSaved(saved, { word: 'zug', meaning: 'train' })).toBe(false);
  });
});
