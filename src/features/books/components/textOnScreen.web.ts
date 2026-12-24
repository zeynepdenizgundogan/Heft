import type { TextPlace } from '../model/textPlace';

/** Every part of a book on the screen has its place in the book as `data-place`. */
const partsIn = (area: HTMLElement) => [...area.querySelectorAll<HTMLElement>('[data-place]')];
/** A printed page counts as one, because its words move when it is enlarged. */
const wordsIn = (part: HTMLElement) =>
  part.querySelector('img') ? [] : [...part.querySelectorAll<HTMLElement>('[role=link]')];

/** A paragraph may be on two screens. Then its first and its last piece are asked. */
const boxOf = (element: HTMLElement, piece: 0 | -1) =>
  [...element.getClientRects()].at(piece) ?? element.getBoundingClientRect();

/** Where a word starts, from the top left corner of the area. */
export function findPlace(area: HTMLElement, { part, word }: TextPlace) {
  const element = area.querySelector<HTMLElement>(`[data-place="${part}"]`);
  if (!element) return null;
  const [box, edge] = [boxOf(wordsIn(element)[word] ?? element, 0), area.getBoundingClientRect()];
  return { left: box.left - edge.left, top: box.top - edge.top };
}

/** The first word on the screen, or on the one that is `ahead` pixels to the right. */
export function firstPlace(area: HTMLElement, ahead = 0): TextPlace | null {
  const edge = area.getBoundingClientRect();
  for (const element of partsIn(area)) {
    const { right, bottom } = boxOf(element, -1);
    if (right - ahead <= edge.left || bottom <= edge.top) continue;
    const part = Number(element.dataset.place);
    const words = wordsIn(element);
    if (words.length === 0) return { part, word: 0 };
    const word = words.findIndex((one) => {
      const box = boxOf(one, 0);
      return box.right - ahead > edge.left && (box.top + box.bottom) / 2 > edge.top;
    });
    if (word !== -1) return { part, word };
  }
  return null;
}
