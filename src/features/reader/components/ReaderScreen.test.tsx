import { fireEvent, screen } from '@testing-library/react-native';

import { strings } from '@/shared/strings';
import { memoryData, renderApp } from '@/testing';

const mockTokenRendered = jest.fn();
jest.mock('./WordToken', () => {
  const React = jest.requireActual('react');
  const { Text } = jest.requireActual('react-native');
  // Same memo as the real component, plus a record of every render.
  const WordToken = React.memo((props: { text: string; index: number; onPress: (i: number) => void }) => {
    mockTokenRendered(props.text);
    return <Text onPress={() => props.onPress(props.index)}>{props.text}</Text>;
  });
  WordToken.displayName = 'WordToken';
  return { WordToken };
});

const URL = '/reader/das-rote-heft';

it('shows the dictionary form, meaning and sentence of a tapped word, and saves an edit', async () => {
  const data = memoryData();
  await renderApp(data, URL);
  await fireEvent.press(await screen.findByText('Bahnhof'));

  expect(screen.getByLabelText(strings.reader.wordLabel).props.value).toBe('der Bahnhof');
  expect(screen.getByLabelText(strings.reader.meaningLabel).props.value).toBe('train station');

  await fireEvent.changeText(screen.getByLabelText(strings.reader.wordLabel), 'der Hauptbahnhof');
  await fireEvent.press(await screen.findByRole('button', { name: strings.reader.save }));

  expect(await screen.findByRole('button', { name: strings.reader.saved })).toBeTruthy();
  expect(await data.words.list()).toMatchObject([
    {
      word: 'der Hauptbahnhof',
      meaning: 'train station',
      sentence: 'Er hat schnell seinen Kaffee getrunken und ist zum Bahnhof gelaufen.',
      textId: 'das-rote-heft',
    },
  ]);
});

it('corrects the saved word when it is edited and saved again in the same sheet', async () => {
  const data = memoryData();
  await renderApp(data, URL);
  await fireEvent.press(await screen.findByText('Bahnhof'));
  await fireEvent.press(await screen.findByRole('button', { name: strings.reader.save }));
  await screen.findByRole('button', { name: strings.reader.saved });

  await fireEvent.changeText(screen.getByLabelText(strings.reader.meaningLabel), 'istasyon');
  await fireEvent.press(screen.getByRole('button', { name: strings.reader.save }));
  await screen.findByRole('button', { name: strings.reader.saved });
  expect((await data.words.list()).map((word) => word.meaning)).toEqual(['istasyon']);
});

it('says so when saving fails, and lets the user try again', async () => {
  const data = memoryData();
  data.words.put = () => Promise.reject(new Error('disk full'));
  await renderApp(data, URL);
  await fireEvent.press(await screen.findByText('Bahnhof'));
  await fireEvent.press(await screen.findByRole('button', { name: strings.reader.save }));
  expect(await screen.findByText(strings.reader.saveFailed)).toBeTruthy();
  expect(screen.getByRole('button', { name: strings.reader.save })).toBeEnabled();
});

it('re-renders only the tapped word, not the whole text', async () => {
  await renderApp(memoryData(), URL);
  const word = await screen.findByText('Bahnhof');
  mockTokenRendered.mockClear();
  await fireEvent.press(word);
  expect(mockTokenRendered.mock.calls).toEqual([['Bahnhof']]);
});

it('explains when the text does not exist', async () => {
  await renderApp(memoryData(), '/reader/unknown');
  expect(await screen.findByText(strings.reader.missing)).toBeTruthy();
});
