import type { BookContents, OriginalFile, PackedBook, UnreadBook } from '../types';

/**
 * A book on Heft's server is one file: the length of the text that comes next, that text as JSON,
 * the pictures, and the PDF. So a device can stop before the PDF.
 */
const HEAD = 4;

type Load = (number: number) => Promise<ArrayBuffer>;

type Text = Omit<BookContents, 'pictures'> & {
  /** Their lengths. */
  pictures: number[];
};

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

/** A book as one file, cut into pieces without a second copy of the whole PDF. */
export function piecesOf({ parts, pictures, glossary, file }: PackedBook, length: number) {
  const text: Text = { parts, pictures: pictures.map((picture) => picture.byteLength), glossary };
  const words = new TextEncoder().encode(JSON.stringify(text));
  const head = new Uint8Array(HEAD);
  new DataView(head.buffer).setUint32(0, words.length);
  const all = [head, words, ...[...pictures, file].map((data) => new Uint8Array(data))];
  const size = all.reduce((sum, one) => sum + one.length, 0);
  return {
    size,
    piece(number: number): ArrayBuffer {
      const piece = new Uint8Array(Math.min(length, size - number * length));
      copy(all, number * length, piece, 'out');
      return piece.buffer;
    },
  };
}

/** So many are kept, because many small places are read from the same piece. */
const KEPT = 3;

/** Reads any place of the file. */
function reader(length: number, load: Load) {
  const pieces = new Map<number, Promise<ArrayBuffer>>();
  const pieceAt = (number: number) => {
    const piece = pieces.get(number) ?? load(number);
    pieces.delete(number);
    pieces.set(number, piece);
    if (pieces.size > KEPT) pieces.delete(pieces.keys().next().value!);
    piece.catch(() => pieces.get(number) === piece && pieces.delete(number));
    return piece;
  };
  return async (start: number, end: number, onLoaded?: (until: number) => void) => {
    const found = new Uint8Array(end - start);
    for (let number = Math.floor(start / length); number * length < end; number++) {
      copy([found], number * length - start, new Uint8Array(await pieceAt(number)), 'in');
      onLoaded?.((number + 1) * length);
    }
    return found.buffer;
  };
}

/** The text at the front, and where the PDF starts. */
async function open(length: number, load: Load) {
  const read = reader(length, load);
  const words = HEAD + new DataView(await read(0, HEAD)).getUint32(0);
  const front = JSON.parse(new TextDecoder().decode(await read(HEAD, words)));
  // Before Heft had a reader, only the glossary was here.
  const text: Text | null = Array.isArray(front.parts) ? front : null;
  const pdf = (text?.pictures ?? []).reduce((sum, picture) => sum + picture, words);
  return { read, words, text, pdf, front };
}

/** What a device keeps of a book. `load` gets one piece after the other. */
export async function unpack(
  size: number,
  length: number,
  load: Load,
  onProgress?: (part: number) => void,
): Promise<BookContents | UnreadBook> {
  const { read, words, text, pdf, front } = await open(length, load);
  const from = text ? words : pdf;
  const to = text ? pdf : size;
  const rest = await read(from, to, (until) => onProgress?.(Math.min(1, until / to)));
  if (!text) return { file: rest, glossary: front };
  let start = 0;
  const pictures = text.pictures.map((picture) => rest.slice(start, (start += picture)));
  onProgress?.(1);
  return { ...text, pictures };
}

/** The PDF of a book on the server. */
export async function originalIn(size: number, length: number, load: Load): Promise<OriginalFile> {
  const { read, pdf } = await open(length, load);
  return { length: size - pdf, read: (start, end) => read(pdf + start, pdf + end) };
}
