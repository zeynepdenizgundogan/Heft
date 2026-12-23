export type Article = 'der' | 'die' | 'das';

const NOUN_WITH_ARTICLE = /^(der|die|das)\s+(\p{Lu}.*)$/iu;

/** Splits "der Bahnhof" into its article and noun. Other words have no article. */
export function splitArticle(text: string): { article: Article | null; rest: string } {
  const trimmed = text.trim();
  const [, article, noun] = NOUN_WITH_ARTICLE.exec(trimmed) ?? [];
  if (!article || !noun || noun[0] !== noun[0]?.toUpperCase()) {
    return { article: null, rest: trimmed };
  }
  return { article: article.toLowerCase() as Article, rest: noun };
}
