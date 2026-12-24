import type { Page } from '@playwright/test';

/** The first one with this name. */
export const word = (page: Page, name: string) => page.getByRole('link', { name, exact: true }).first();

/** Whether the printed letters of a word are really below its place: how much of the picture there has ink. */
export const isOnLetters = (page: Page, name: string) =>
  word(page, name).evaluate((element) => {
    const image = element.closest('[data-place]')!.querySelector('img')!;
    // Safari gives a wrong box for an enlarged picture in columns, but the right one for its window.
    let area: Element = image;
    while (getComputedStyle(area).overflowX === 'visible') area = area.parentElement!;
    const [box, { left, top }] = [element.getBoundingClientRect(), area.getBoundingClientRect()];
    const all = { left: left - area.scrollLeft, top: top - area.scrollTop };
    const scale = image.naturalWidth / image.offsetWidth;
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [Math.round(box.width * scale), Math.round(box.height * scale)];
    const context = canvas.getContext('2d')!;
    context.drawImage(image, (box.left - all.left) * scale, (box.top - all.top) * scale, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    // How many of its columns have ink. There is none in the room between two words.
    const columns = Array.from({ length: canvas.width }, (_, x) =>
      Array.from({ length: canvas.height }, (_row, y) => data[(y * canvas.width + x) * 4]!).some((red) => red < 150));
    return columns.filter(Boolean).length / columns.length;
  });
