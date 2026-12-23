import { defineContent } from '@/data';
import { lookUp, parseText } from '@/features/reader/model';

import { bundledContent } from './index';

describe('defineContent', () => {
  it('treats content as personal unless told otherwise', () => {
    const item = defineContent({
      id: 'a', title: 'A', level: null, body: 'Hallo.', source: 'me', license: 'none', glossary: {},
      visibility: undefined,
    });
    expect(item.visibility).toBe('personal');
  });
});

describe.each(bundledContent)('bundled content: $title', (item) => {
  it('may be distributed and names its source and license', () => {
    expect(item.visibility).toBe('distributable');
    expect(item.source).not.toBe('');
    expect(item.license).not.toBe('');
  });

  it('has a meaning for every word', () => {
    const words = parseText(item.body).flat().filter((token) => token.isWord);
    const missing = words.filter((token) => lookUp(token.text, item.glossary) === null);
    expect(missing).toEqual([]);
  });

  it('is about 120 words long', () => {
    const count = parseText(item.body).flat().filter((token) => token.isWord).length;
    expect(count).toBeGreaterThanOrEqual(110);
    expect(count).toBeLessThanOrEqual(130);
  });
});
