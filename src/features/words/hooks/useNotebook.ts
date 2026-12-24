import { useData, useDeletion } from '@/data';

import { useSavedWords } from './useSavedWords';

/** The words of the notebook: the list, deleting, and taking the last deletion back. */
export function useNotebook() {
  const { words: repository } = useData();
  return { words: useSavedWords(), ...useDeletion(repository) };
}
