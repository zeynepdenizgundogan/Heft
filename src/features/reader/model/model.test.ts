import { lookUp, parseText, plainText, sentenceAt, startsOf, stepFontSize } from './index';

const words = (body: string) =>
  parseText(body).flat().filter((token) => token.isWord).map((token) => token.text);

const sentenceOf = (body: string, word: string) => {
  const paragraph = parseText(body).find((tokens) => tokens.some((t) => t.text === word))!;
  return sentenceAt(paragraph, paragraph.findIndex((t) => t.text === word))
    .map((token) => token.text)
    .join('');
};

describe('parseText', () => {
  it('splits paragraphs at blank lines', () => {
    expect(parseText('Eins.\n\nZwei.\n\n\nDrei.')).toHaveLength(3);
  });

  it('keeps every character, so the text is shown unchanged', () => {
    const body = '„Gehört das Heft Ihnen?“, fragte er – leise.';
    expect(parseText(body).flat().map((token) => token.text).join('')).toBe(body);
  });

  it('keeps German, Turkish and hyphenated words whole', () => {
    expect(words('Straße, Übung: ığdır İzmir E-Mail geht’s 42 mañana')).toEqual([
      'Straße', 'Übung', 'ığdır', 'İzmir', 'E-Mail', 'geht’s', 'mañana',
    ]);
  });

  it('returns nothing for an empty text', () => {
    expect(parseText('  \n\n ')).toEqual([]);
  });
});

it('knows where each word starts in its paragraph', () => {
  const [paragraph] = parseText('Der Zug, „ja“.');
  const text = plainText(paragraph!);
  expect(text).toBe('Der Zug, „ja“.');
  startsOf(paragraph!).forEach((start, index) => {
    expect(text.startsWith(paragraph![index]!.text, start)).toBe(true);
  });
  expect(startsOf(paragraph!).slice(0, 3)).toEqual([0, 3, 4]);
});

describe('sentenceAt', () => {
  it('finds the sentence around a word', () => {
    expect(sentenceOf('Er kam. Der Zug war voll. Sie ging.', 'Zug')).toBe('Der Zug war voll.');
  });

  it('does not stop at abbreviations and dates', () => {
    expect(sentenceOf('Obst, z. B. Äpfel, ist gut. Ja.', 'Äpfel')).toBe('Obst, z. B. Äpfel, ist gut.');
    expect(sentenceOf('Am 3. Mai war er da. Ja.', 'war')).toBe('Am 3. Mai war er da.');
  });

  it('keeps a quoted question together with the words that follow it', () => {
    const body = '„Gehört das Ihnen?“, fragte er. Sie lächelte.';
    expect(sentenceOf(body, 'fragte')).toBe('„Gehört das Ihnen?“, fragte er.');
  });

  it('separates sentences inside a quotation', () => {
    expect(sentenceOf('Sie lächelte. „Ja! Ich lerne.“', 'lerne')).toBe('Ich lerne.“');
  });
});

describe('lookUp', () => {
  const glossary = {
    ging: { word: 'gehen', meaning: 'to go' },
    Morgen: { word: 'der Morgen', meaning: 'morning' },
    morgen: { word: 'morgen', meaning: 'tomorrow' },
    Auf: { word: 'auf', meaning: 'on' },
  };

  it('finds the dictionary form', () => {
    expect(lookUp('ging', glossary)?.word).toBe('gehen');
  });

  it('respects capital letters, which change the meaning in German', () => {
    expect(lookUp('Morgen', glossary)?.meaning).toBe('morning');
    expect(lookUp('morgen', glossary)?.meaning).toBe('tomorrow');
  });

  it('ignores capital letters only when there is no exact match', () => {
    expect(lookUp('Ging', glossary)?.word).toBe('gehen');
    expect(lookUp('auf', glossary)?.word).toBe('auf');
  });

  it('returns null for unknown words, including names of object members', () => {
    expect(lookUp('Haus', glossary)).toBeNull();
    expect(lookUp('constructor', glossary)).toBeNull();
  });
});

describe('stepFontSize', () => {
  it('moves one step and stops at both ends', () => {
    expect(stepFontSize(19, 1)).toBe(22);
    expect(stepFontSize(19, -1)).toBe(17);
    expect(stepFontSize(17, -1)).toBe(17);
    expect(stepFontSize(30, 1)).toBe(30);
  });
});
