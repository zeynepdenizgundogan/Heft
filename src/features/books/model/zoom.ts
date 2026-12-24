const STEPS = [1, 1.25, 1.5, 2, 2.5, 3];
/** One notch of a mouse wheel counts as 100 or more, a trackpad sends many small numbers. */
const MOST_WHEEL = 25;

/** At 1 the page is as wide as the screen. */
export const limitZoom = (zoom: number): number => Math.min(3, Math.max(1, zoom));

/** The next step from any zoom, or null at the end. */
export const stepZoom = (zoom: number, direction: 1 | -1): number | null =>
  (direction === 1 ? STEPS.find((step) => step > zoom) : STEPS.findLast((step) => step < zoom)) ?? null;

export function wheelZoom(zoom: number, delta: number): number {
  const turned = Math.min(MOST_WHEEL, Math.max(-MOST_WHEEL, delta));
  return limitZoom(zoom * Math.exp(-turned / 100));
}

interface Zoomed {
  scroll: { left: number; top: number };
  /** The point of the screen that keeps its place on the page. */
  around: { x: number; y: number };
  /** The width of the screen, and of the page before and after. */
  screen: number;
  before: number;
  after: number;
}

export function scrollAfterZoom({ scroll, around, screen, before, after }: Zoomed): Zoomed['scroll'] {
  // A page that is not as wide as the screen is in the middle.
  const margin = (page: number) => Math.max(0, (screen - page) / 2);
  const grown = after / before;
  return {
    left: (scroll.left + around.x - margin(before)) * grown + margin(after) - around.x,
    top: (scroll.top + around.y) * grown - around.y,
  };
}
