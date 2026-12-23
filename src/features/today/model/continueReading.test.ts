import { defineContent } from '@/data';

import { nextText } from './continueReading';

const text = (id: string) =>
  defineContent({ id, title: id, level: null, body: 'Ja.', source: 's', license: 'l', glossary: {} });
const library = [text('a'), text('b')];

describe('nextText', () => {
  it('continues the last opened text', () => {
    expect(nextText(library, 'b')).toEqual({ item: library[1], started: true });
  });

  it('suggests the first text when nothing was opened or the text is gone', () => {
    expect(nextText(library, null)).toEqual({ item: library[0], started: false });
    expect(nextText(library, 'deleted')).toEqual({ item: library[0], started: false });
  });

  it('has nothing to offer when the library is empty', () => {
    expect(nextText([], 'a')).toBeNull();
  });
});
