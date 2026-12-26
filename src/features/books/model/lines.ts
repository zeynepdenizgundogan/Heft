/** A line of a page. All numbers are widths of the page, so pages of any size can be compared. */
export interface Line {
  text: string;
  left: number;
  right: number;
  /** The line the letters stand on. */
  bottom: number;
  /** Of the letters. */
  height: number;
}

/** A piece of a line, as it is in the PDF. */
export interface Piece extends Line {
  /** Whether the line ends after it. */
  ends: boolean;
  /** Not written from left to right, as the name below a photo sometimes is. */
  turned?: boolean;
}

export function linesOf(pieces: Piece[]): Line[] {
  const lines: Line[] = [];
  let open: Line | null = null;
  let longest = 0;
  for (const { ends, ...piece } of pieces) {
    if (piece.text.trim() !== '') {
      if (!open || Math.abs(open.bottom - piece.bottom) > Math.max(open.height, piece.height) / 2) {
        open = { ...piece, text: '' };
        longest = 0;
        lines.push(open);
      }
      open.right = Math.max(open.right, piece.right);
      // A small raised number does not say how large the letters are.
      if (piece.text.length > longest) {
        longest = piece.text.length;
        open.height = piece.height;
        open.bottom = piece.bottom;
      }
    }
    if (open) open.text += piece.text;
    if (ends) open = null;
  }
  return lines.map((line) => ({ ...line, text: line.text.trim() }));
}

/** The height of the letters of most of the text. */
export function usualHeight(lines: Line[]): number {
  const letters = lines.reduce((sum, { text }) => sum + text.length, 0);
  let before = 0;
  const middle = lines
    .toSorted((a, b) => a.height - b.height)
    .find(({ text }) => (before += text.length) >= letters / 2);
  return middle?.height ?? 0;
}

const LARGER = 1.2;

export const isLarge = (line: Line, usual: number): boolean => line.height > usual * LARGER;

/** From one line of a paragraph to the next. */
export function usualStep(pages: { lines: Line[] }[]): number {
  const steps = pages
    .flatMap(({ lines }) => lines.slice(1).map((line, index) => line.bottom - lines[index]!.bottom))
    .filter((step) => step > 0)
    .sort((a, b) => a - b);
  return steps[Math.floor((steps.length - 1) / 2)] ?? 0;
}

const LARGER_GAP = 1.25;

/** Whether there is more room between two lines than in a paragraph. */
export const isApart = (above: Line, below: Line, step: number): boolean =>
  below.bottom - above.bottom > step * LARGER_GAP;
