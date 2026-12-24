import type { Line } from './lines';
import { withoutMargins } from './withoutMargins';

const line = (text: string, more: Partial<Line> = {}): Line => ({
  text, left: 0.1, right: 0.9, bottom: 0.5, height: 0.02, ...more,
});
/** Lines below each other. An empty text is a larger gap. */
function page(...texts: (string | Line)[]) {
  let bottom = 0.1;
  const lines = texts.flatMap((text): Line[] => {
    bottom += 0.03;
    if (text === '') return [];
    return [typeof text === 'string' ? line(text, { bottom }) : { ...text, bottom }];
  });
  return { lines, pictures: [] };
}
const texts = (pages: ReturnType<typeof page>[]) =>
  withoutMargins(pages).map(({ lines }) => lines.map(({ text }) => text));

/** The same on every page, so only the gap tells it from a running title. */
const STORY = ['Er ist müde.', 'Er geht nach Hause.', 'Dann schläft er.'];
const NAMES = ['Eins.', 'Zwei.', 'Drei.', 'Vier.', 'Fünf.', 'Sechs.'];

it('leaves out page numbers, and what every page has at its edge', () => {
  const pages = NAMES.map((text, index) =>
    index % 2 === 0
      ? page('Der Zug', '', text, ...STORY, '', `– ${index + 7} –`)
      : page(`${index + 7} Leichte Lektüre`, '', text, ...STORY),
  );
  expect(texts(pages)).toEqual(NAMES.map((text) => [text, ...STORY]));
});

it('leaves out a title and a number that are two lines', () => {
  const pages = NAMES.map((text, index) => page('Der Zug', `${index + 7}`, '', text, ...STORY));
  expect(texts(pages)).toEqual(NAMES.map((text) => [text, ...STORY]));
});

it('keeps the names of chapters, numbers in the story, and text that comes back', () => {
  const story = [
    page('Kapitel 1', '', 'Eins.', 'Ja.'), page('Zwei.', 'Er zählt:', '', '3'), page('Kapitel 2', '', 'Drei.', 'Nein.'),
    page('Vier.', 'Ja.'), page('Kapitel 3', '', 'Fünf.'),
  ];
  expect(texts(story)).toEqual(story.map(({ lines }) => lines.map(({ text }) => text)));
});

it('keeps a large title, also when it comes back', () => {
  const title = line('Der Zug', { height: 0.04 });
  const pages = ['Eins.', 'Zwei.', 'Drei.', 'Vier.'].map((text) => page(title, '', `Der Mann im Hof sagt: ${text}`));
  expect(texts(pages)[2]).toEqual(['Der Zug', 'Der Mann im Hof sagt: Drei.']);
});

it('leaves out a misread page number when the other pages have one', () => {
  const pages = [7, 8, 9, 70, 11, 12].map((number, index) => page(NAMES[index]!, ...STORY, '', String(number)));
  expect(texts(pages)).toEqual(NAMES.map((text) => [text, ...STORY]));
});

it('keeps the number of a chapter above the text when page numbers are below it', () => {
  const pages = NAMES.map((text, index) =>
    index === 3 ? page('2', '', text, ...STORY, '', '10') : page(text, ...STORY, '', '', '', `${index + 7}`),
  );
  expect(texts(pages)[3]).toEqual(['2', 'Vier.', ...STORY]);
});
