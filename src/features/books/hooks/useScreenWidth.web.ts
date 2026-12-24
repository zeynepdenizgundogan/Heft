import { useLayoutEffect, useState, type RefObject } from 'react';

/** The width of an element, also after the device was turned. Null before it is known. */
export function useScreenWidth(area: RefObject<HTMLElement | null>) {
  const [width, setWidth] = useState<number | null>(null);
  useLayoutEffect(() => {
    const element = area.current;
    if (!element) return;
    const measure = () => setWidth(element.clientWidth);
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [area]);
  return width;
}
