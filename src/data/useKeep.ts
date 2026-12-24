import { useCallback, useState } from 'react';

interface Kept {
  id: string;
}

export interface Store<T> {
  put(item: T): Promise<void>;
  remove(id: string): Promise<void>;
}

/** A removed id never comes back, because other devices are told to remove it. */
export const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

/**
 * Keeps words or sentences. A stored one never changes, so a corrected one takes the place of the
 * `old` one. Resolves to null when it could not be kept.
 */
export function useKeep<T extends Kept>(repository: Store<T>) {
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const keep = useCallback(
    async (item: T, old?: T): Promise<T | null> => {
      setSaving(true);
      setFailed(false);
      try {
        await repository.put(item);
        if (old) await repository.remove(old.id);
        return item;
      } catch {
        setFailed(true);
        return null;
      } finally {
        setSaving(false);
      }
    },
    [repository],
  );
  return { saving, failed, keep };
}
