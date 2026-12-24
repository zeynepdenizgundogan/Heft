import { ServerError } from '@/data';

import { strings } from '../strings';

/** Says what went wrong with a book. */
export function explain(error: unknown): string {
  const { problems } = strings;
  // The server throws only its own errors. Anything else happened while saving.
  if (!(error instanceof ServerError)) return problems.storage;
  return error.problem === 'offline' || error.problem === 'gone' ? problems[error.problem] : problems.other;
}
