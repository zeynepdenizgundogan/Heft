import { useLocalSearchParams } from 'expo-router';

import { BookScreen } from '@/features/books';

export default function BookRoute() {
  const { bookId } = useLocalSearchParams<{ bookId: string }>();
  return <BookScreen key={bookId} bookId={bookId} />;
}
