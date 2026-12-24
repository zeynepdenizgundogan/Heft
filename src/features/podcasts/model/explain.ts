import { ServerError } from '@/data';
import { strings } from '@/shared/strings';

/** Says what went wrong while an episode was searched or prepared. */
export function explain(error: unknown): string {
  const { problems } = strings.podcasts;
  // The server throws only its own errors. Anything else happened while saving.
  if (!(error instanceof ServerError)) return problems.storage;
  if (error.problem === 'quota' && error.detail) {
    const [hours = 0, minutes = 0] = error.detail.split(':').map(Number);
    return problems.quotaUntil(hours, minutes);
  }
  switch (error.problem) {
    case 'offline':
    case 'helperToken':
    case 'helperMissing':
    case 'asleep':
    case 'quota':
    case 'gone':
    case 'noAudio':
      return problems[error.problem];
    default:
      return error.detail ?? problems.other;
  }
}

/** The same for an episode that plays from the internet. */
export function explainListening(error: unknown): string {
  const offline = error instanceof ServerError && error.problem === 'offline';
  return offline ? strings.listen.needsInternet : explain(error);
}
