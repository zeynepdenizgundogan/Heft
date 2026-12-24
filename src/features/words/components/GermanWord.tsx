import { splitArticle } from '@/shared/lib/article';
import { AppText } from '@/shared/ui';

interface GermanWordProps {
  /** With its article: "der Bahnhof". */
  word: string;
  variant?: 'word' | 'heading';
}

/** The article has its own color, as in a Vokabelheft. */
export function GermanWord({ word, variant = 'word' }: GermanWordProps) {
  const { article, rest } = splitArticle(word);
  return (
    <AppText
      variant={variant}
      accessibilityLanguage="de"
      accessibilityRole={variant === 'heading' ? 'header' : undefined}>
      {article && (
        <AppText variant={variant} color={article}>
          {`${article} `}
        </AppText>
      )}
      {rest}
    </AppText>
  );
}
