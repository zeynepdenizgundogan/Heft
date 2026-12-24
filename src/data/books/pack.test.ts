import type { BookContents, PackedBook } from '../types';
import { originalIn, piecesOf, unpack } from './pack';

const bytes = (length: number, first: number) => new Uint8Array(length).map((_, index) => index + first).buffer;
const list = (data: ArrayBuffer) => [...new Uint8Array(data)];
const file = bytes(23, 100);
const contents: BookContents = {
  parts: [
    { page: 0, kind: 'heading', text: 'Die Tür' },
    { page: 0, kind: 'picture', picture: 1, width: 40, height: 30 },
    { page: 1, kind: 'text', text: 'Er öffnet die Tür.' },
  ],
  pictures: [bytes(9, 1), bytes(5, 50)],
  glossary: { Tür: { word: 'die Tür', meaning: 'door' } },
};

/** Sends a book, and counts the pieces that are asked for. */
function sent(book: PackedBook, length: number) {
  const { size, piece } = piecesOf(book, length);
  const pieces = Array.from({ length: Math.ceil(size / length) }, (_, number) => piece(number));
  expect(pieces.reduce((sum, one) => sum + one.byteLength, 0)).toBe(size);
  const asked: number[] = [];
  const load = async (number: number) => {
    asked.push(number);
    return pieces[number]!;
  };
  return { size, load, asked, count: pieces.length };
}

describe.each([4, 7, 1000])('in pieces of %i', (length) => {
  it('brings what is read to a device, without the PDF', async () => {
    const { size, load, asked } = sent({ ...contents, file }, length);
    const progress: number[] = [];
    const back = (await unpack(size, length, load, (part) => progress.push(part))) as BookContents;
    expect(back.parts).toEqual(contents.parts);
    expect(back.glossary).toEqual(contents.glossary);
    expect(back.pictures.map(list)).toEqual(contents.pictures.map(list));
    expect('file' in back).toBe(false);
    expect(new Set(asked).size).toBe(asked.length);
    expect(Math.max(...asked)).toBeLessThan((size - file.byteLength) / length);
    expect(progress.at(-1)).toBe(1);
  });

  it('reads any place of the PDF', async () => {
    const { size, load } = sent({ ...contents, file }, length);
    const original = await originalIn(size, length, load);
    expect(original.length).toBe(23);
    expect(list(await original.read(0, 23))).toEqual(list(file));
    expect(list(await original.read(6, 15))).toEqual(list(file).slice(6, 15));
  });
});

it('asks for each piece once', async () => {
  const { size, load, asked } = sent({ ...contents, file }, 7);
  const original = await originalIn(size, 7, load);
  await Promise.all([original.read(0, 9), original.read(3, 9)]);
  await original.read(0, 9);
  expect(new Set(asked).size).toBe(asked.length);
});

it('asks again for a piece that did not arrive', async () => {
  const { size, load } = sent({ ...contents, file }, 1000);
  const once = jest.fn(load).mockRejectedValueOnce(new Error('offline'));
  const read = originalIn(size, 1000, once);
  await expect(read).rejects.toThrow('offline');
  expect((await originalIn(size, 1000, once)).length).toBe(23);
});

/** Books were sent like this before Heft had a reader: the length of the glossary, the glossary and the PDF. */
it('still opens a book from before the reader', async () => {
  // A word may have the name of one of our fields.
  const glossary = { ...contents.glossary, parts: { word: 'der Part', meaning: 'part' } };
  const words = new TextEncoder().encode(JSON.stringify(glossary));
  const whole = new Uint8Array(4 + words.length + file.byteLength);
  new DataView(whole.buffer).setUint32(0, words.length);
  whole.set(words, 4);
  whole.set(new Uint8Array(file), 4 + words.length);
  const load = async (number: number) => whole.slice(number * 7, number * 7 + 7).buffer;

  const back = await unpack(whole.length, 7, load);
  expect(back).toMatchObject({ glossary });
  expect('file' in back && list(back.file)).toEqual(list(file));
  const original = await originalIn(whole.length, 7, load);
  expect(list(await original.read(0, original.length))).toEqual(list(file));
});
