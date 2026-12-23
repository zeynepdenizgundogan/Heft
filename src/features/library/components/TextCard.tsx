import { useRouter } from 'expo-router';

import type { ContentItem } from '@/data';
import { strings } from '@/shared/strings';
import { AppText, Card } from '@/shared/ui';

export function TextCard({ item, wordCount }: { item: ContentItem; wordCount: number }) {
  const router = useRouter();
  return (
    <Card
      onPress={() => router.push({ pathname: '/reader/[textId]', params: { textId: item.id } })}>
      <AppText variant="heading" accessibilityLanguage="de">
        {item.title}
      </AppText>
      <AppText color="textSecondary">{strings.library.details(item.level, wordCount)}</AppText>
      <AppText variant="caption" color="textSecondary">
        {strings.library.source(item.source)}
      </AppText>
    </Card>
  );
}
