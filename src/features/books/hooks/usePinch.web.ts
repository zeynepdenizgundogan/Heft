import { useEffect, useRef, type RefObject } from 'react';

import { MOST_ZOOM } from '../model/zoom';

export interface Point {
  x: number;
  y: number;
}

const limit = (zoom: number) => Math.min(MOST_ZOOM, Math.max(1, zoom));

/** Zooms with two fingers, or with the wheel and Ctrl, which is also what a trackpad sends. */
export function usePinch(
  area: RefObject<HTMLElement | null>,
  zoom: number,
  onZoom: (zoom: number, around: Point) => void,
) {
  const start = useRef({ distance: 0, zoom: 1 });
  useEffect(() => {
    const element = area.current;
    if (!element) return;
    const inside = (x: number, y: number): Point => {
      const box = element.getBoundingClientRect();
      return { x: x - box.left, y: y - box.top };
    };
    const fingers = ({ touches: [a, b] }: TouchEvent) =>
      a && b && {
        distance: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
        middle: inside((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2),
      };
    const begin = (event: TouchEvent) => {
      const two = fingers(event);
      if (two) start.current = { distance: two.distance, zoom };
    };
    const move = (event: TouchEvent) => {
      const two = fingers(event);
      if (!two) return;
      if (event.cancelable) event.preventDefault();
      onZoom(limit((start.current.zoom * two.distance) / start.current.distance), two.middle);
    };
    const wheel = (event: WheelEvent) => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      onZoom(limit(zoom * Math.exp(-event.deltaY / 100)), inside(event.clientX, event.clientY));
    };
    element.addEventListener('touchstart', begin, { passive: true });
    element.addEventListener('touchmove', move, { passive: false });
    element.addEventListener('wheel', wheel, { passive: false });
    return () => {
      element.removeEventListener('touchstart', begin);
      element.removeEventListener('touchmove', move);
      element.removeEventListener('wheel', wheel);
    };
  }, [area, zoom, onZoom]);
}
