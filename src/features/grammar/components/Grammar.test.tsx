import { fireEvent, render, screen } from '@testing-library/react-native';

import { strings } from '../strings';
import { TOPICS } from '../model/topics';
import { Grammar } from './Grammar';

const { perfect, dativePreposition } = strings.topics;
const row = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name.replace(/[()]/g, '\\$&')}`) });

it('shows what is in the sentence, and explains it after a tap', async () => {
  await render(<Grammar text="Ich bin mit dem Bus nach Hause gefahren." />);
  expect(screen.getByRole('header', { name: strings.title })).toBeTruthy();
  expect(screen.getByText('bin … gefahren')).toBeTruthy();
  expect(screen.queryByText(perfect.why)).toBeNull();

  await fireEvent.press(row(perfect.title));
  expect(row(perfect.title).props.accessibilityState).toMatchObject({ expanded: true });
  expect(screen.getByText(perfect.why)).toBeTruthy();
  expect(screen.queryByText(dativePreposition.why)).toBeNull();

  await fireEvent.press(row(perfect.title));
  expect(screen.queryByText(perfect.why)).toBeNull();
});

it('shows a topic once, with all its places', async () => {
  await render(<Grammar text="Er fährt mit dem Bus zum Bahnhof." />);
  expect(screen.getAllByText(dativePreposition.title)).toHaveLength(1);
  expect(screen.getByText('mit dem Bus, zum Bahnhof')).toBeTruthy();
});

it('says what a pair of words means', async () => {
  await render(<Grammar text="Ich trinke weder Kaffee noch Tee." />);
  await fireEvent.press(row(strings.topics.pair.title));
  expect(screen.getByText(/neither … nor/)).toBeTruthy();
});

it('says so when it finds nothing', async () => {
  await render(<Grammar text="Der rote Bus." />);
  expect(screen.getByText(strings.nothing)).toBeTruthy();
});

it('explains every topic', () => {
  for (const topic of TOPICS) expect(strings.topics[topic].why.length).toBeGreaterThan(40);
});
