import type { BookStore } from '../types';

/** Books are only on the site: what shows their pages does not run on phones. */
export const openBooks = (): BookStore | null => null;
