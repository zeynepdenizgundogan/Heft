import type { Book } from '@/data';

/** `size` is only known when the book is sent, because its glossary counts too. */
export const createBook = (title: string, pages: number, now: number): Book => ({
  id: `${now}-${Math.random().toString(36).slice(2, 10)}`,
  title,
  pages,
  size: 0,
  addedAt: now,
  page: 0,
  pageAt: 0,
});
