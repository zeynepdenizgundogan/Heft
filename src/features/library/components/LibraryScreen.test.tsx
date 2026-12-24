import { screen } from '@testing-library/react-native';

import type { Episode } from '@/data';
import { memoryData, renderApp } from '@/testing';

const episode = (id: string, addedAt: number, podcast: string): Episode => ({
  id, addedAt, title: `Episode ${id}`, podcast, date: null, seconds: 60, feed: `https://feed.example/${podcast}`,
  feedId: id, position: 0, listenedAt: 0, source: '', license: '', visibility: 'personal',
});

it('lists the episodes below the name of their podcast', async () => {
  const episodes = [
    episode('1', 1, 'Slow German'), episode('2', 2, 'Easy German'), episode('3', 3, 'Slow German'),
  ].map((one) => ({ episode: one, transcript: null }));
  await renderApp(memoryData({ episodes }), '/library');
  await screen.findByRole('header', { name: 'Easy German' });
  const shown = screen.getAllByText(/^(Slow|Easy) German$|^Episode /).map(({ children }) => children[0]);
  expect(shown).toEqual(['Slow German', 'Episode 3', 'Episode 1', 'Easy German', 'Episode 2']);
});
