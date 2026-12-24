import { act, fireEvent, screen } from '@testing-library/react-native';

import { ServerError, type Book } from '@/data';
import { strings as shared } from '@/shared/strings';
import { memoryData, renderApp } from '@/testing';

import { strings } from '../strings';
import type { BookTextProps } from './BookText';
import type { OriginalPictureProps } from './OriginalPicture';

let mockText: BookTextProps;
let mockPicture: OriginalPictureProps;
jest.mock('./BookText', () => ({
  BookText: (props: BookTextProps) => {
    mockText = props;
    return null;
  },
}));
jest.mock('./OriginalPicture', () => {
  const { Text } = jest.requireActual('react-native');
  return {
    OriginalPicture: (props: OriginalPictureProps) => {
      mockPicture = props;
      return <Text>{`picture of page ${props.page}`}</Text>;
    },
  };
});

const book: Book = { id: 'a', title: 'Book', pages: 3, size: 9, addedAt: 1, page: 1, pageAt: 100 };
const open = async (more: Parameters<typeof memoryData>[0] = {}) => {
  const data = memoryData({ books: [{ book, onDevice: true }], ...more });
  await renderApp(data, '/book/a');
  await screen.findByRole('button', { name: strings.original });
  return data;
};
const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));

it('opens page by page at first, and remembers the other way on this device', async () => {
  const data = await open();
  expect(mockText).toMatchObject({ view: 'pages', firstPage: 1, fontSize: 19 });
  await press(strings.scroll);
  expect(mockText.view).toBe('scroll');
  expect((await data.preferences.load()).bookView).toBe('scroll');
  await press(strings.pageByPage);
  expect(mockText.view).toBe('pages');
});

it('opens the way that was used last', async () => {
  await open({ preferences: { bookView: 'scroll' } });
  expect(mockText.view).toBe('scroll');
});

it('changes the size of the text, as in the reader', async () => {
  const data = await open();
  await press(shared.reader.larger);
  expect(mockText.fontSize).toBe(22);
  expect((await data.preferences.load()).readerFontSize).toBe(22);
});

it('opens a tapped word', async () => {
  await open();
  await act(async () => mockText.onSelect({ part: 1, tokens: [{ text: 'Zug', isWord: true, sentence: 0 }], token: 0 }));
  expect(await screen.findByLabelText(shared.reader.wordLabel)).toHaveProp('value', 'Zug');
  expect(mockText.selected).toMatchObject({ part: 1, token: 0 });
});

it('shows the page as it is in the book, and those next to it', async () => {
  await open();
  await act(async () => mockText.onTurn(2));
  await press(strings.original);
  expect(await screen.findByText('picture of page 2')).toBeTruthy();
  expect(screen.getByRole('button', { name: strings.next })).toBeDisabled();
  await press(strings.previous);
  expect(await screen.findByText('picture of page 1')).toBeTruthy();
  expect(screen.getByLabelText(strings.spokenPlace(2, 3))).toBeTruthy();
  // Looking at another page is not reading on.
  await press(shared.common.back);
  expect(await screen.findByLabelText(strings.spokenPlace(3, 3))).toBeTruthy();
});

it('explains that the original page needs internet, also when it is lost later', async () => {
  let offline = true;
  const original = async () => {
    if (offline) throw new ServerError('offline');
    return { length: 3, read: async () => new ArrayBuffer(3) };
  };
  await open({ bookshelf: { original } });
  await press(strings.original);
  expect(await screen.findByText(strings.problems.offline)).toBeTruthy();
  offline = false;
  await press(strings.retry);
  expect(await screen.findByText('picture of page 1')).toBeTruthy();
  await act(async () => mockPicture.onFail(new ServerError('offline')));
  expect(await screen.findByText(strings.problems.offline)).toBeTruthy();
  await press(strings.retry);
  expect(await screen.findByText('picture of page 1')).toBeTruthy();
});
