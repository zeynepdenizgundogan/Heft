import { ServerError } from '@/data';
import { strings } from '@/shared/strings';

import { explain, findMissing } from './explain';

const { problems } = strings.account;

it.each([
  ['wrong', 'password', problems.wrong],
  ['weak', 'password', problems.weak],
  ['closed', 'password', problems.closed],
  ['wait', 'password', problems.wait],
  ['notSetUp', 'password', problems.notSetUp],
  ['notOwner', 'email', problems.notOwner],
  ['offline', 'password', problems.offline],
  ['quota', 'password', problems.other],
] as const)('explains "%s" next to the %s', (problem, field, text) => {
  expect(explain(new ServerError(problem), false)).toEqual({ field, text });
});

it('says what needs internet, and does not show an error nobody expected', () => {
  expect(explain(new ServerError('offline'), true).text).toBe(problems.offlineNew);
  expect(explain(new TypeError('x is undefined'), false).text).toBe(problems.other);
});

it('finds the first empty field', () => {
  expect(findMissing(' ', '')?.field).toBe('email');
  expect(findMissing('a@b.c', '')?.field).toBe('password');
  expect(findMissing('a@b.c', 'x')).toBeNull();
});
