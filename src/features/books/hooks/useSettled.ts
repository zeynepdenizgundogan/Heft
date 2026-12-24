import { useEffect, useState } from 'react';

const REST_MS = 200;

/** The value once it stopped changing, so that a pinch does not draw the pages again at every step. */
export function useSettled<T>(value: T): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), REST_MS);
    return () => clearTimeout(timer);
  }, [value]);
  return settled;
}
