import { ServerError } from '@/data';

import { strings } from '../strings';

/** The PDF of a book can't be read. */
export class UnreadableError extends Error {}

/** Says what went wrong with a book. */
export function explain(error: unknown): string {
  const { problems } = strings;
  if (error instanceof UnreadableError) return strings.unreadable;
  // The server throws only its own errors. Anything else happened while saving.
  if (!(error instanceof ServerError)) return problems.storage;
  return error.problem === 'offline' || error.problem === 'gone' ? problems[error.problem] : problems.other;
}
