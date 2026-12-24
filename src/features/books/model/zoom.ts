const STEPS = [1, 1.25, 1.5, 2, 2.5, 3];

export const MOST_ZOOM = 3;

/** The next step from any zoom, or null at the end. At 1 the page is as wide as the screen. */
export const stepZoom = (zoom: number, direction: 1 | -1): number | null =>
  (direction === 1 ? STEPS.find((step) => step > zoom) : STEPS.findLast((step) => step < zoom)) ?? null;
