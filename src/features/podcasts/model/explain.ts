import { HelperError } from '@/data';
import { strings } from '@/shared/strings';

/** Says what went wrong while an episode was searched or prepared. */
export function explain(error: unknown): string {
  const { problems } = strings.podcasts;
  // The helper throws only its own errors. Anything else happened while saving.
  if (!(error instanceof HelperError)) return problems.storage;
  if (error.problem === 'other') return error.detail ?? problems.other;
  if (error.problem === 'quota' && error.detail) {
    const [hours = 0, minutes = 0] = error.detail.split(':').map(Number);
    return problems.quotaUntil(hours, minutes);
  }
  return problems[error.problem];
}
