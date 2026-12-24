import type { BookRights } from '../types';

/** Books belong to their publishers, so every one of them is personal. */
export const BOOK_RIGHTS: BookRights = {
  source: 'Added by the owner',
  license: 'All rights reserved',
  visibility: 'personal',
};
