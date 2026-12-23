import { openDatabaseAsync } from 'expo-sqlite';

import { openSqliteRepositories } from './sqlite/repositories';
import type { Repositories } from './types';

export async function openRepositories(): Promise<Repositories> {
  const db = await openDatabaseAsync('heft.db');
  return openSqliteRepositories(db);
}
