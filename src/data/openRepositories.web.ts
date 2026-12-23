import { openIndexedDbRepositories } from './indexeddb/repositories';
import type { Repositories } from './types';

export function openRepositories(): Promise<Repositories> {
  // Asks the browser not to clear episodes and words when space gets short.
  void navigator.storage?.persist?.();
  return openIndexedDbRepositories('heft');
}
