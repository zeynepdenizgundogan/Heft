import { useData, useDeletion, useStored } from '@/data';

/** The sentences of the notebook: the list, deleting, and taking the last deletion back. */
export function useSentences() {
  const { sentences: repository } = useData();
  return { sentences: useStored(repository.list), ...useDeletion(repository) };
}
