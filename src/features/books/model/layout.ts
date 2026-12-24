interface Size {
  width: number;
  height: number;
}

/** Every page is as wide as the column. All numbers are widths of the column, so zooming keeps them. */
export interface Layout {
  pages: { top: number; height: number }[];
  height: number;
}

export function layOut(sizes: Size[], gap: number): Layout {
  const pages: Layout['pages'] = [];
  let bottom = 0;
  for (const { width, height } of sizes) {
    const top = pages.length === 0 ? 0 : bottom + gap;
    pages.push({ top, height: height / width });
    bottom = top + height / width;
  }
  return { pages, height: bottom };
}

/** The first and last page that can be seen from `top`, on a screen of this height. */
export function pagesNear({ pages }: Layout, top: number, height: number): [number, number] {
  const first = pages.findIndex((page) => page.top + page.height > top);
  const last = pages.findLastIndex((page) => page.top < top + height);
  return [Math.max(0, first), Math.max(0, last)];
}

/** A little below the top, where people read. */
const READING = 0.25;

export function pageAt({ pages, height }: Layout, top: number, screen: number): number {
  const almost = 0.01;
  if (top > 0 && top + screen >= height - almost) return pages.length - 1;
  return Math.max(0, pages.findLastIndex((page) => page.top <= top + screen * READING));
}
