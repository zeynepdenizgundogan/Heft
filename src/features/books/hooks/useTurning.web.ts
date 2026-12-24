import { useEffect, useEffectEvent, useRef, type TouchEvent } from 'react';

import { isMarking } from '@/features/sentences';

const FAR = 50;

/** Turns the page with a swipe or the arrow keys, unless something else is open or text is being marked. */
export function useTurning(step: (direction: 1 | -1) => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const press = useEffectEvent(({ key, target }: KeyboardEvent) => {
    if (target instanceof HTMLInputElement || isMarking() || document.querySelector('[aria-modal=true]')) return;
    if (key === 'ArrowRight') step(1);
    if (key === 'ArrowLeft') step(-1);
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => press(event);
    document.addEventListener('keydown', listen);
    return () => document.removeEventListener('keydown', listen);
  }, []);
  return {
    onTouchStart: ({ touches }: TouchEvent) => {
      const finger = touches[0];
      start.current = finger && touches.length === 1 ? { x: finger.clientX, y: finger.clientY } : null;
    },
    onTouchEnd: ({ changedTouches }: TouchEvent) => {
      const end = changedTouches[0];
      const from = start.current;
      start.current = null;
      if (!from || !end || isMarking()) return;
      const [x, y] = [end.clientX - from.x, end.clientY - from.y];
      if (Math.abs(x) > FAR && Math.abs(x) > 2 * Math.abs(y)) step(x < 0 ? 1 : -1);
    },
  };
}
