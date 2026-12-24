import { fireEvent, screen } from '@testing-library/react-native';

import type { SavedWord } from '@/data';
import { strings } from '@/shared/strings';
import { memoryData, renderApp } from '@/testing';

const word = (id: string, text: string, createdAt: number): SavedWord => ({
  id, word: text, meaning: `meaning of ${text}`, sentence: '', textId: 't', createdAt,
});

it('says how to start when no word is saved', async () => {
  await renderApp(memoryData(), '/notebook');
  expect(await screen.findByText(strings.words.empty)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: strings.words.readText }));
  expect(screen).toHavePathname('/library');
});

it('deletes a word and brings it back with Undo', async () => {
  const data = memoryData({ words: [word('1', 'gehen', 1), word('2', 'der Zug', 2)] });
  await renderApp(data, '/notebook');

  await fireEvent.press(await screen.findByRole('button', { name: 'Delete gehen' }));
  expect(await screen.findByText(strings.words.deleted('gehen'))).toBeTruthy();
  expect(screen.queryByText('meaning of gehen')).toBeNull();
  expect(await data.words.list()).toHaveLength(1);

  await fireEvent.press(screen.getByRole('button', { name: strings.words.undo }));
  expect(await screen.findByText('meaning of gehen')).toBeTruthy();
  expect(await data.words.list()).toHaveLength(2);
});

describe('a tapped word', () => {
  const senses = [{ meaning: 'to go', example: { german: 'Wir gehen.', english: 'We are going.' } }];
  const dictionary = { gehen: [{ kind: 'verb', senses }] };

  it('shows what was saved with it, also without internet, and keeps changed notes', async () => {
    const saved = { ...word('1', 'gehen', 1), details: { kind: 'verb', senses }, notes: 'zu Fuß' };
    const data = memoryData({ words: [saved, word('2', 'der Zug', 2)] });
    await renderApp(data, '/notebook');
    await fireEvent.press(await screen.findByRole('button', { name: 'gehen' }));
    expect(await screen.findByText('Wir gehen.')).toBeTruthy();
    expect(screen.queryByText(strings.word.needsInternet)).toBeNull();

    await fireEvent.changeText(screen.getByDisplayValue('zu Fuß'), 'nach + dative');
    await fireEvent.press(screen.getByRole('button', { name: strings.word.saveNotes }));
    expect(await screen.findByRole('button', { name: strings.word.notesSaved })).toBeTruthy();
    const [, changed, ...more] = await data.words.list();
    expect(more).toEqual([]);
    expect(changed).toEqual({ ...saved, id: expect.any(String), notes: 'nach + dative' });
    expect(changed?.id).not.toBe('1');
  });

  it('is looked up when it was saved before Heft had a dictionary', async () => {
    await renderApp(memoryData({ words: [word('1', 'gehen', 1)], dictionary }), '/notebook');
    await fireEvent.press(await screen.findByRole('button', { name: 'gehen' }));
    expect(await screen.findByText('We are going.')).toBeTruthy();
    // The user may have written this meaning.
    expect(screen.getAllByText('meaning of gehen')).toHaveLength(2);
  });

  it('shows its meaning when there is no internet', async () => {
    await renderApp(memoryData({ words: [word('1', 'gehen', 1)] }), '/notebook');
    await fireEvent.press(await screen.findByRole('button', { name: 'gehen' }));
    expect(await screen.findByText(strings.word.needsInternet)).toBeTruthy();
    expect(screen.getAllByText('meaning of gehen')).toHaveLength(2);
  });
});

it('can undo deleting the only word', async () => {
  await renderApp(memoryData({ words: [word('1', 'gehen', 1)] }), '/notebook');
  await fireEvent.press(await screen.findByRole('button', { name: 'Delete gehen' }));
  expect(await screen.findByText(strings.words.empty)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: strings.words.undo }));
  expect(await screen.findByText('meaning of gehen')).toBeTruthy();
});
