import { splitArticle } from './article';

describe('splitArticle', () => {
  it('reads the article of a noun', () => {
    expect(splitArticle('der Bahnhof')).toEqual({ article: 'der', rest: 'Bahnhof' });
    expect(splitArticle('  Die   Übung ')).toEqual({ article: 'die', rest: 'Übung' });
  });

  it('leaves other words alone', () => {
    expect(splitArticle('gehen')).toEqual({ article: null, rest: 'gehen' });
    expect(splitArticle('das')).toEqual({ article: null, rest: 'das' });
    expect(splitArticle('derselbe')).toEqual({ article: null, rest: 'derselbe' });
    expect(splitArticle('die meisten')).toEqual({ article: null, rest: 'die meisten' });
  });
});
