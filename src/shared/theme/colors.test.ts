import { dark, light, type Palette } from './colors';

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (high + 0.05) / (low + 0.05);
}

const TEXT_PAIRS: [keyof Palette, keyof Palette][] = [
  ...(['text', 'textSecondary', 'primary', 'der', 'die', 'das', 'error'] as const).flatMap(
    (color): [keyof Palette, keyof Palette][] => [
      [color, 'background'],
      [color, 'surface'],
    ],
  ),
  ['onPrimary', 'primary'],
  ['text', 'highlight'],
  ...(['yellow', 'green', 'blue', 'red', 'purple'] as const).map(
    (color): [keyof Palette, keyof Palette] => ['text', color],
  ),
  ...(['text', 'textSecondary', 'primary', 'error'] as const).map(
    (color): [keyof Palette, keyof Palette] => [color, 'coverLabel'],
  ),
];

describe.each([
  ['light', light],
  ['dark', dark],
])('%s palette', (_name, palette) => {
  it.each(TEXT_PAIRS)('%s on %s is readable (WCAG AA)', (text, background) => {
    expect(contrast(palette[text], palette[background])).toBeGreaterThanOrEqual(4.5);
  });
});
