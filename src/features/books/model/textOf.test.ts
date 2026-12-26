import { textOf } from './textOf';

const line = (text: string) => ({ text, left: 0, right: 1, bottom: 1, height: 1 });
const picture = { page: 0, kind: 'picture', picture: 0, width: 1, height: 1 } as const;

it('is what a part says, also a printed page', () => {
  expect(textOf({ page: 0, kind: 'text', text: 'Der Zug' })).toBe('Der Zug');
  expect(textOf(picture)).toBe('');
  expect(textOf({ ...picture, lines: [line('Ich fahre zum Bahn-'), line('hof.')] })).toBe('Ich fahre zum Bahnhof.');
});
