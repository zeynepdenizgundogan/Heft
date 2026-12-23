import { useRouter } from 'expo-router';

import { strings } from '@/shared/strings';
import { AppText, Card } from '@/shared/ui';

import type { NextText } from '../model/continueReading';

export function ContinueCard({ next: { item, started } }: { next: NextText }) {
  const router = useRouter();
  return (
    <Card
      onPress={() => router.push({ pathname: '/reader/[textId]', params: { textId: item.id } })}>
      <AppText variant="button" color="primary">
        {started ? strings.today.continueReading : strings.today.startReading}
      </AppText>
      <AppText variant="heading" accessibilityLanguage="de">
        {item.title}
      </AppText>
      <AppText color="textSecondary" numberOfLines={2} accessibilityLanguage="de">
        {item.body}
      </AppText>
    </Card>
  );
}
