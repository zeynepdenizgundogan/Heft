import { piecesOf, unpack } from './pack';

const file = new Uint8Array(23).map((_, index) => index + 100).buffer;
const glossary = { Tür: { word: 'die Tür', meaning: 'door' } };

it.each([4, 7, 1000])('takes a book apart and puts it together again, in pieces of %i', async (length) => {
  const { size, piece } = piecesOf({ file, glossary }, length);
  const count = Math.ceil(size / length);
  const sent = Array.from({ length: count }, (_, number) => piece(number));
  expect(sent.reduce((sum, one) => sum + one.byteLength, 0)).toBe(size);
  const back = await unpack(size, length, async (number) => sent[number]!);
  expect([...new Uint8Array(back.file)]).toEqual([...new Uint8Array(file)]);
  expect(back.glossary).toEqual(glossary);
});
