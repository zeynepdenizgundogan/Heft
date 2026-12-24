import type { Bookshelf, BookStore, Session, Shelf } from '../types';

/** Makes the list on this device the same as the server's, and tells the server where the user stopped. */
export async function refreshBooks(
  store: BookStore,
  shelf: Pick<Bookshelf, 'list'>,
  session: Session,
  signal?: AbortSignal,
): Promise<Shelf> {
  const here = await store.list();
  const places = here.flatMap(({ id, page, pageAt }) => (pageAt > 0 ? [{ id, page, at: pageAt }] : []));
  const news = await shelf.list(session, places, signal);
  await store.update(news.books, here.map(({ id }) => id));
  return news;
}
