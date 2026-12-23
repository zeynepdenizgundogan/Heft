import { ServerError } from '@/data';
import { strings } from '@/shared/strings';

export interface Problem {
  field: 'email' | 'password';
  text: string;
}

/** Says why logging in or signing up failed, next to the field that can fix it. */
export function explain(error: unknown, isNew: boolean): Problem {
  const { problems } = strings.account;
  const problem = error instanceof ServerError ? error.problem : 'other';
  switch (problem) {
    case 'notOwner':
      return { field: 'email', text: problems.notOwner };
    case 'offline':
      return { field: 'password', text: isNew ? problems.offlineNew : problems.offline };
    case 'closed':
    case 'weak':
    case 'wrong':
    case 'wait':
    case 'notSetUp':
      return { field: 'password', text: problems[problem] };
    default:
      return { field: 'password', text: problems.other };
  }
}

/** The first field that is still empty. */
export function findMissing(email: string, password: string): Problem | null {
  const { problems } = strings.account;
  if (email.trim() === '') return { field: 'email', text: problems.noEmail };
  if (password === '') return { field: 'password', text: problems.noPassword };
  return null;
}
