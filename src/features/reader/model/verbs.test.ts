import { tap } from './wordsForTests';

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

  it('knows that a preposition can stand before a quote', () => {
    expect(tap('Er wartet auf „Godot“.', 'wartet')?.word).toBe('warten');
    expect(tap('Er wartet auf (viele) Leute.', 'wartet')?.word).toBe('warten');
  });

  it('knows that a verb before a comma has all its parts', () => {
    expect(tap('Als er sie sah, hatte sie eine Mütze an.', 'sah')?.word).toBe('sehen');
  });

  it('finds the end of a clause before "as", "than" and "to do"', () => {
    expect(tap('Er sieht aus wie sein Vater.', 'sieht')?.word).toBe('aussehen');
    expect(tap('Es fängt an zu regnen.', 'fängt')?.word).toBe('anfangen');
    expect(tap('Ich rufe (wie immer) an.', 'an')?.word).toBe('anrufen');
  });

  it('does not take a fixed phrase for a part of the verb', () => {
    expect(tap('Ich gehe ab und zu ins Kino.', 'gehe')?.word).toBe('gehen');
    expect(tap('Ich gehe ab und zu.', 'gehe')?.word).toBe('gehen');
  });

  it('knows a verb when only its second meaning starts with "to"', () => {
    expect(tap('Ich gebe es zurück.', 'gebe')?.word).toBe('zurückgeben');
  });

  it('only finds verbs', () => {
    expect(tap('Was hattest du gestern vor?', 'vor')?.word).toBe('vorhaben');
  });

  it('leaves the part of another clause alone', () => {
    expect(tap('Ich komme später, das Licht ist an.', 'komme')?.word).toBe('kommen');
    expect(tap('Ich rufe Peter, Anna und Tom an.', 'rufe')?.word).toBe('anrufen');
  });

  it('does not take "please" for a verb', () => {
    expect(tap('Machen Sie bitte das Licht aus!', 'bitte')).toBeNull();
  });
});
