const SIZES = [17, 19, 22, 26, 30];

/** The next larger or smaller size, or the same one at either end. */
export function stepFontSize(size: number, direction: 1 | -1): number {
  const next =
    direction === 1
      ? SIZES.find((candidate) => candidate > size)
      : SIZES.findLast((candidate) => candidate < size);
  return next ?? size;
}
