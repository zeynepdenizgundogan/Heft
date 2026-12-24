import { isApart, isLarge, usualHeight, usualStep, type Line } from './lines';

/** Page numbers and running titles are not more than two lines, and apart from the text. */
const EDGE = 2;
const OFTEN = 3;
const ONLY_NUMBER = /^\P{L}*\d{1,3}\P{L}*$/u;

/** Leaves out the page numbers, and the title that is above or below the text of every page. */
export function withoutMargins<T extends { lines: Line[] }>(pages: T[]): T[] {
  const usual = usualHeight(pages.flatMap(({ lines }) => lines));
  const step = usualStep(pages);
  const edges = pages.map(({ lines }, page) => {
    const sorted = lines.toSorted((a, b) => a.bottom - b.bottom);
    const isGap = (index: number) => sorted[index] && isApart(sorted[index - 1]!, sorted[index], step);
    const top = [...Array(EDGE).keys()].find((index) => isGap(index + 1));
    const last = sorted.length - 1;
    const bottom = [...Array(EDGE).keys()].find((index) => last > index && isGap(last - index));
    const outer = sorted.filter(
      (line, index) =>
        !isLarge(line, usual) && ((top !== undefined && index <= top) || (bottom !== undefined && index >= last - bottom)),
    );
    return new Map(outer.map((line) => [line, nameOf(line.text, page)]));
  });
  const counts = new Map<string, number>();
  for (const edge of edges) for (const name of new Set(edge.values())) counts.set(name, (counts.get(name) ?? 0) + 1);
  const comesBack = (name: string) => counts.get(name)! >= OFTEN;
  const hasNumbers = edges.some((edge) => [...edge].some(([{ text }, name]) => ONLY_NUMBER.test(text) && comesBack(name)));
  return pages.map((page, index) => ({
    ...page,
    lines: page.lines.filter((line) => {
      const name = edges[index]!.get(line);
      // A scanner may misread a number, so it does not have to be the right one.
      return name === undefined || !(comesBack(name) || (hasNumbers && ONLY_NUMBER.test(line.text)));
    }),
  }));
}

/** The same for a line that comes back. A page number grows with the pages, the number of a chapter does not. */
function nameOf(text: string, page: number): string {
  const [number] = /^\d+|\d+$/.exec(text.replace(/^[^\p{L}\d]+|[^\p{L}\d]+$/gu, '')) ?? [];
  const letters = text.replace(/[^\p{L}]/gu, '').toLowerCase();
  return `${letters} ${number === undefined ? '' : Number(number) - page}`;
}
