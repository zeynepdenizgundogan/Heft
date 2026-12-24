import { act, fireEvent, screen } from '@testing-library/react-native';

import { ServerError, type Book, type Bookshelf } from '@/data';
import { strings as shared } from '@/shared/strings';
import { memoryData, OWNER, renderApp } from '@/testing';

import type { readBook, Reading, ReadOptions } from '../pdf/readBook';
import { strings } from '../strings';

const STORY = 'Es war einmal ein Mann. Er fuhr mit vielen Zügen durch das ganze Land.';
const reading = (...texts: string[]): Reading => ({
  pages: texts.length,
  parts: texts.map((text, page) => ({ page, kind: 'text', text })),
  pictures: [],
});
let mockRead: typeof readBook;
jest.mock('../pdf/pickPdf', () => ({
  pickPdf: async () => ({ name: 'Der_Mann im Zug.pdf', file: new ArrayBuffer(2_500_000) }),
}));
jest.mock('../pdf/readBook', () => ({
  readBook: (...args: Parameters<typeof readBook>) => mockRead(...args),
}));
beforeEach(() => (mockRead = async () => reading(STORY)));

const book = (id: string, more: Partial<Book> = {}): Book => ({
  id, title: `Book ${id}`, pages: 64, size: 12_000_000, addedAt: 1, page: 0, pageAt: 0, ...more,
});
const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));

describe('in the library', () => {
  it('says that books are not on phones', async () => {
    await renderApp(memoryData(), '/library');
    expect(await screen.findByText(strings.onlyOnSite)).toBeTruthy();
    expect(screen.queryByRole('button', { name: strings.add })).toBeNull();
  });

  it('shows the books and the room they use, and downloads one', async () => {
    const data = memoryData({ books: [{ book: book('a', { page: 11, pageAt: 5 }) }, { book: book('b', { size: 2e9 }), onDevice: true }] });
    await renderApp(data, '/library');
    expect(await screen.findByText(strings.used('2.0 GB', '4.5 GB'))).toBeTruthy();
    expect(screen.getByText(`${strings.details(64, '12 MB')} · ${strings.onPage(12)}`)).toBeTruthy();
    expect(screen.getAllByText(strings.onDevice)).toHaveLength(1);
    await press(strings.download('Book a'));
    expect(await screen.findAllByText(strings.onDevice)).toHaveLength(2);
  });

  it('shows the books without internet too', async () => {
    const offline = async () => Promise.reject(new ServerError('offline'));
    await renderApp(memoryData({ books: [{ book: book('a'), onDevice: true }], bookshelf: { list: offline } }), '/library');
    expect(await screen.findByText('Book a')).toBeTruthy();
  });
});

describe('adding a book', () => {
  it('keeps it on the server and on this device, with the meanings of its words', async () => {
    const data = memoryData({ books: [] });
    await renderApp(data, '/library');
    expect(await screen.findByText(strings.empty)).toBeTruthy();
    await press(strings.add);
    expect(await screen.findByText(strings.details(1, '2.5 MB'))).toBeTruthy();
    expect(screen.getByLabelText(strings.name).props.value).toBe('Der Mann im Zug');
    await fireEvent.changeText(screen.getByLabelText(strings.name), 'Der Mann');
    await press(strings.save);
    expect(await screen.findByText(strings.onDevice)).toBeTruthy();
    expect(screen.queryByLabelText(strings.name)).toBeNull();

    const [added] = (await data.bookshelf.list(OWNER, [])).books;
    expect(added).toMatchObject({ title: 'Der Mann', pages: 1, size: 2_500_000 });
    const { glossary, parts } = (await data.books!.open(added!.id))!;
    expect(glossary).toEqual({ Zügen: { word: 'der Zug', meaning: 'train' } });
    expect(parts).toEqual([{ page: 0, kind: 'text', text: STORY }]);
  });

  it('does not add a book twice when the first try arrived without an answer', async () => {
    const data = memoryData({ books: [] });
    const { upload } = data.bookshelf;
    let tries = 0;
    data.bookshelf.upload = async (...args) => {
      const added = await upload(...args);
      if (tries++ === 0) throw new ServerError('offline');
      return added;
    };
    await renderApp(data, '/library');
    await press(strings.add);
    await press(strings.save);
    await press(strings.retry);
    expect(await screen.findByText(strings.onDevice)).toBeTruthy();
    expect((await data.bookshelf.list(OWNER, [])).books).toHaveLength(1);
  });

  it('stays closed when the user closes it while the book is read', async () => {
    let finish: (book: Reading) => void = () => {};
    let signal: AbortSignal | undefined;
    mockRead = (_file, options) => {
      signal = options?.signal;
      return new Promise((resolve) => (finish = resolve));
    };
    await renderApp(memoryData({ books: [] }), '/library');
    await press(strings.add);
    expect(await screen.findByText(strings.reading)).toBeTruthy();
    await press(shared.common.close);
    expect(signal?.aborted).toBe(true);
    await act(async () => finish(reading(STORY)));
    expect(screen.queryByLabelText(strings.name)).toBeNull();
  });

  it('tells how far it is, and that pictures of pages take longer', async () => {
    let tell: ReadOptions['onProgress'];
    mockRead = (_file, options) => {
      tell = options?.onProgress;
      return new Promise(() => {});
    };
    await renderApp(memoryData({ books: [] }), '/library');
    await press(strings.add);
    await act(async () => tell?.({ page: 3, pages: 64, scanned: false }));
    expect(screen.getByText(strings.readingPage(3, 64))).toBeTruthy();
    await act(async () => tell?.({ page: 4, pages: 64, scanned: true }));
    expect(screen.getByText(strings.scanning)).toBeTruthy();
    expect(screen.getByText(strings.readingPage(4, 64))).toBeTruthy();
  });

  it('refuses a book without words, and what it can’t open', async () => {
    mockRead = async () => reading('', '');
    await renderApp(memoryData({ books: [] }), '/library');
    await press(strings.add);
    expect(await screen.findByText(strings.noText)).toBeTruthy();
    expect(screen.queryByRole('button', { name: strings.save })).toBeNull();
    await press(shared.common.close);
    mockRead = async () => Promise.reject(new Error('InvalidPDFException'));
    await press(strings.add);
    expect(await screen.findByText(strings.unreadable)).toBeTruthy();
  });

  it('says when it needs internet to read pictures', async () => {
    mockRead = async () => Promise.reject(new ServerError('offline'));
    await renderApp(memoryData({ books: [] }), '/library');
    await press(strings.add);
    expect(await screen.findByText(strings.problems.offline)).toBeTruthy();
  });

  it('stops when the user closes the sheet', async () => {
    let signal: AbortSignal | undefined;
    const upload: Bookshelf['upload'] = (_session, _book, _contents, options) => {
      signal = options?.signal;
      return new Promise(() => {});
    };
    const data = memoryData({ books: [], bookshelf: { upload } });
    await renderApp(data, '/library');
    await press(strings.add);
    await press(strings.save);
    expect(await screen.findByText(strings.sending(0))).toBeTruthy();
    await press(shared.common.close);
    expect(signal?.aborted).toBe(true);
    expect(screen.queryByText(strings.sending(0))).toBeNull();
    // The next one starts from the beginning.
    await press(strings.add);
    expect((await screen.findByRole('button', { name: strings.save })).props.accessibilityState?.disabled).toBeFalsy();
    expect(await data.books!.list()).toEqual([]);
  });

  it('shows what could be deleted when there is no room, the largest first', async () => {
    const upload = async () => Promise.reject(new ServerError('full'));
    const books = [{ book: book('small') }, { book: book('large', { size: 3e9 }) }];
    await renderApp(memoryData({ books, bookshelf: { upload } }), '/library');
    await press(strings.add);
    await press(strings.save);
    expect(await screen.findByText(strings.full)).toBeTruthy();
    const listed = screen.getAllByText(/^Book \w+ · /).map(({ children }) => children.join(''));
    expect(listed).toEqual(['Book large · 3.0 GB', 'Book small · 12 MB']);
  });
});

describe('the page of a book', () => {
  it('downloads a book that is not here', async () => {
    const data = memoryData({ books: [{ book: book('a') }] });
    await renderApp(data, '/book/a');
    expect(await screen.findByText(strings.away)).toBeTruthy();
    await press(strings.downloadIt);
    expect(await screen.findByLabelText(strings.spokenPlace(1, 64))).toBeTruthy();
    expect(await data.books!.open('a')).not.toBeNull();
  });

  it('reads a book from before the reader when it is downloaded', async () => {
    const glossary = { Zug: { word: 'der Zug', meaning: 'train' } };
    const download = async () => ({ file: new ArrayBuffer(3), glossary });
    const data = memoryData({ books: [{ book: book('a') }], bookshelf: { download } });
    await renderApp(data, '/book/a');
    await press(strings.downloadIt);
    expect(await screen.findByLabelText(strings.spokenPlace(1, 64))).toBeTruthy();
    expect(await data.books!.open('a')).toEqual({ parts: reading(STORY).parts, pictures: [], glossary });
  });

  it('makes room on this device only', async () => {
    const data = memoryData({ books: [{ book: book('a'), onDevice: true }] });
    await renderApp(data, '/book/a');
    await press(strings.delete);
    await press(strings.removeDownload);
    expect(await screen.findByText(strings.away)).toBeTruthy();
    expect((await data.bookshelf.list(OWNER, [])).books).toHaveLength(1);
  });

  it('deletes a book everywhere, but only with internet', async () => {
    const data = memoryData({ books: [{ book: book('a'), onDevice: true }] });
    const remove = data.bookshelf.delete;
    data.bookshelf.delete = async () => Promise.reject(new ServerError('offline'));
    await renderApp(data, '/book/a');
    await press(strings.delete);
    await press(strings.deleteEverywhere);
    expect(await screen.findByText(strings.problems.offline)).toBeTruthy();
    expect(await data.books!.list()).toHaveLength(1);

    data.bookshelf.delete = remove;
    await press(strings.deleteEverywhere);
    expect(await screen.findByText(strings.empty)).toBeTruthy();
    expect(await data.books!.list()).toEqual([]);
  });

  it('explains when the book does not exist', async () => {
    await renderApp(memoryData({ books: [] }), '/book/x');
    expect(await screen.findByText(strings.missing)).toBeTruthy();
    await act(async () => undefined);
  });
});
