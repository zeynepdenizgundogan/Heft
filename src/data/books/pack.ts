import type { BookContents } from '../types';

/** The first bytes say how long the glossary is that comes next. The PDF is the rest. */
const HEAD = 4;

/** Copies between `parts`, seen as one long file, and a piece of it that begins at `start`. */
function copy(parts: Uint8Array[], start: number, piece: Uint8Array, direction: 'out' | 'in') {
  let begin = 0;
  for (const part of parts) {
    const from = Math.max(start, begin);
    const to = Math.min(start + piece.length, begin + part.length);
    if (from < to) {
      const inPart = part.subarray(from - begin, to - begin);
      const inPiece = piece.subarray(from - start, to - start);
      if (direction === 'out') inPiece.set(inPart);
      else inPart.set(inPiece);
    }
    begin += part.length;
  }
}

/** A book with its glossary as one file, cut into pieces without a second copy of the whole PDF. */
export function piecesOf({ file, glossary }: BookContents, length: number) {
  const words = new TextEncoder().encode(JSON.stringify(glossary));
  const head = new Uint8Array(HEAD);
  new DataView(head.buffer).setUint32(0, words.length);
  const size = HEAD + words.length + file.byteLength;
  return {
    size,
    piece(number: number): ArrayBuffer {
      const piece = new Uint8Array(Math.min(length, size - number * length));
      copy([head, words, new Uint8Array(file)], number * length, piece, 'out');
      return piece.buffer;
    },
  };
}

/** Puts a book together again. `load` gets one piece after the other. */
export async function unpack(
  size: number,
  length: number,
  load: (number: number) => Promise<ArrayBuffer>,
): Promise<BookContents> {
  const first = await load(0);
  const words = new Uint8Array(new DataView(first).getUint32(0));
  const file = new Uint8Array(size - HEAD - words.length);
  const parts = [new Uint8Array(HEAD), words, file];
  copy(parts, 0, new Uint8Array(first), 'in');
  for (let number = 1; number * length < size; number++) {
    copy(parts, number * length, new Uint8Array(await load(number)), 'in');
  }
  return { file: file.buffer, glossary: JSON.parse(new TextDecoder().decode(words)) };
}
