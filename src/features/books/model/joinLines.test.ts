import { joinLines } from './joinLines';

it('joins lines, and words that are divided at the end of a line', () => {
  expect(
    joinLines([' Der Zug fährt vom Bahn-', 'hof ab. Vor-', 'und Nachteile hat die  S-', 'Bahn auch.']),
  ).toBe('Der Zug fährt vom Bahnhof ab. Vor- und Nachteile hat die S-Bahn auch.');
});

it('knows the other ways to divide a word', () => {
  for (const end of ['Bahn- ', 'Bahn\u2010', 'Bahn\u00AD']) expect(joinLines([end, 'hof ist'])).toBe('Bahnhof ist');
  // Some books have this sign inside of words too.
  expect(joinLines(['Bahn\u00ADhof'])).toBe('Bahnhof');
});

it('leaves a dash alone', () => {
  expect(joinLines(['Er kam -', 'und ging.'])).toBe('Er kam - und ging.');
});
