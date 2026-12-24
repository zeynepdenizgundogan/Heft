import type { BookStore } from '../types';
import { openBookStore } from './indexedDbBookStore';

export const openBooks = (): BookStore | null => openBookStore('heft-books');
