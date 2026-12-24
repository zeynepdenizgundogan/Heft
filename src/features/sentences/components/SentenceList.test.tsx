import { fireEvent, screen } from '@testing-library/react-native';

import type { SavedSentence } from '@/data';
import { strings as shared } from '@/shared/strings';
import { memoryData, renderApp } from '@/testing';

import { strings } from '../strings';

const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));

const sentence: SavedSentence = {
  id: 's', createdAt: 1, text: 'Er wartet auf den Bus.', from: 'Das rote Heft', notes: 'auf + accusative',
  mark: { textId: 'gone', color: 'yellow', start: { part: 0, offset: 0 }, end: { part: 0, offset: 22 } },
};
const open = async (sentences: SavedSentence[]) => {
  const data = memoryData({ sentences });
  await renderApp(data, '/notebook');
  await fireEvent.press(await screen.findByRole('tab', { name: strings.title }));
  return data;
};

it('says how to keep the first sentence', async () => {
  await open([]);
  expect(await screen.findByText(strings.empty)).toBeTruthy();
});

it('shows sentences with their note and where they are from, also after the text was deleted', async () => {
  await open([sentence]);
  expect(await screen.findByText(sentence.text)).toBeTruthy();
  expect(screen.getByText('auf + accusative')).toBeTruthy();
  expect(screen.getByText('Das rote Heft')).toBeTruthy();
});

it('changes the note and the color of a sentence', async () => {
  const data = await open([sentence]);
  await fireEvent.press(await screen.findByRole('button', { name: /Er wartet auf den Bus.*auf \+ accusative.*Das rote Heft.*Yellow/ }));
  await fireEvent.press(screen.getByRole('radio', { name: strings.colors.purple }));
  await fireEvent.changeText(screen.getByLabelText(strings.note), 'warten');
  await press(strings.save);
  expect(await data.sentences.list()).toEqual([
    { ...sentence, id: expect.any(String), notes: 'warten', mark: { ...sentence.mark, color: 'purple' } },
  ]);
  expect((await data.sentences.list())[0]?.id).not.toBe('s');
});

it('keeps Undo while the user looks at the words', async () => {
  await open([sentence]);
  await press(strings.delete(sentence.text));
  await fireEvent.press(screen.getByRole('tab', { name: shared.words.title }));
  expect(screen.queryByRole('button', { name: shared.words.undo })).toBeNull();
  await fireEvent.press(screen.getByRole('tab', { name: strings.title }));
  expect(await screen.findByRole('button', { name: shared.words.undo })).toBeTruthy();
});

it('deletes a sentence and brings it back with Undo', async () => {
  const data = await open([sentence]);
  await press(strings.delete(sentence.text));
  expect(await screen.findByText(strings.empty)).toBeTruthy();
  expect(await data.sentences.list()).toEqual([]);
  await press(shared.words.undo);
  expect(await screen.findByText(sentence.text)).toBeTruthy();
});
