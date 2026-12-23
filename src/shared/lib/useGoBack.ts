import { useRouter, type Href } from 'expo-router';

/** Goes back, or to `fallback` when there is no previous screen, as after a reload. */
export function useGoBack(fallback: Href): () => void {
  const router = useRouter();
  return () => (router.canGoBack() ? router.back() : router.replace(fallback));
}
