import { openIndexedDbRepositories } from './indexeddb/repositories';
import type { Repositories } from './types';

export function openRepositories(): Promise<Repositories> {
  return openIndexedDbRepositories('heft');
}
