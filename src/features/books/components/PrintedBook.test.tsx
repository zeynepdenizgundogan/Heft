import { fireEvent, screen } from '@testing-library/react-native';

import type { BookPart } from '@/data';
import { memoryData, OWNER, renderApp } from '@/testing';

import { strings } from '../strings';

const mockParts: BookPart[] = [
  { page: 0, kind: 'text', text: 'Es war einmal ein Mann. Er fuhr durch das ganze Land und kam nie nach Hause.' },
  {
    page: 1, kind: 'picture', picture: 0, width: 1400, height: 1980,
    lines: [{ text: 'Ich nehme viele Zügen ___', left: 0.1, right: 0.6, bottom: 0.2, height: 0.02 }],
  },
];
jest.mock('../pdf/pickPdf', () => ({ pickPdf: async () => ({ name: 'Kurs.pdf', file: new ArrayBuffer(8) }) }));
jest.mock('../pdf/readBook', () => ({
  readBook: async () => ({ pages: 2, parts: mockParts, pictures: [new ArrayBuffer(8)] }),
}));
const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));

it('says how many pages stay as they were printed, and knows their words too', async () => {
  const data = memoryData({ books: [] });
  await renderApp(data, '/library');
  await press(strings.add);
  expect(await screen.findByText(strings.printed(1))).toBeTruthy();
  await press(strings.save);
  expect(await screen.findByText(strings.onDevice)).toBeTruthy();
  const [added] = (await data.bookshelf.list(OWNER, [])).books;
  const { glossary, parts } = (await data.books!.open(added!.id))!;
  expect(glossary.Zügen).toEqual({ word: 'der Zug', meaning: 'train' });
  expect(parts).toEqual(mockParts);
});
