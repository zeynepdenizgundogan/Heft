import { useCallback, useState } from 'react';

/** Hands an error from a promise to the nearest error screen, as if rendering had failed. */
export function useAsyncError(): (error: unknown) => void {
  const [, setState] = useState(null);
  return useCallback((error) => {
    setState(() => {
      throw error;
    });
  }, []);
}
