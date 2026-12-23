import { fireEvent, screen } from '@testing-library/react-native';

import type { SavedWord } from '@/data';
import { strings } from '@/shared/strings';
import { memoryData, renderApp } from '@/testing';

const word = (id: string, text: string, createdAt: number): SavedWord => ({
  id, word: text, meaning: `meaning of ${text}`, sentence: '', textId: 't', createdAt,
});

it('says how to start when no word is saved', async () => {
  await renderApp(memoryData(), '/words');
  expect(await screen.findByText(strings.words.empty)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: strings.words.readText }));
  expect(screen).toHavePathname('/library');
});

it('deletes a word and brings it back with Undo', async () => {
  const data = memoryData({ words: [word('1', 'gehen', 1), word('2', 'der Zug', 2)] });
  await renderApp(data, '/words');

  await fireEvent.press(await screen.findByRole('button', { name: 'Delete gehen' }));
  expect(await screen.findByText(strings.words.deleted('gehen'))).toBeTruthy();
  expect(screen.queryByText('meaning of gehen')).toBeNull();
  expect(await data.words.list()).toHaveLength(1);

  await fireEvent.press(screen.getByRole('button', { name: strings.words.undo }));
  expect(await screen.findByText('meaning of gehen')).toBeTruthy();
  expect(await data.words.list()).toHaveLength(2);
});

it('can undo deleting the only word', async () => {
  await renderApp(memoryData({ words: [word('1', 'gehen', 1)] }), '/words');
  await fireEvent.press(await screen.findByRole('button', { name: 'Delete gehen' }));
  expect(await screen.findByText(strings.words.empty)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: strings.words.undo }));
  expect(await screen.findByText('meaning of gehen')).toBeTruthy();
});
