import { useLocalSearchParams } from 'expo-router';

import { ReaderScreen } from '@/features/reader';

export default function ReaderRoute() {
  const { textId } = useLocalSearchParams<{ textId: string }>();
  return <ReaderScreen key={textId} textId={textId} />;
}
