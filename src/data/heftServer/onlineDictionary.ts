import type { OnlineDictionary } from '../types';
import type { Ask } from './ask';

export function createOnlineDictionary(ask: Ask): OnlineDictionary {
  return {
    lookUp: ({ token }, words, signal) => ask('/words', { token, post: { words }, signal }),
  };
}
