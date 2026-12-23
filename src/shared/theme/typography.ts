import { StyleSheet } from 'react-native';

/** Reading text and headings use Literata, the interface uses Atkinson Hyperlegible Next. */
export const fonts = {
  reading: 'Literata_400Regular',
  heading: 'Literata_600SemiBold',
  interface: 'AtkinsonHyperlegibleNext_400Regular',
  interfaceStrong: 'AtkinsonHyperlegibleNext_600SemiBold',
} as const;

export const READING_LINE_HEIGHT = 1.6;

export const typography = StyleSheet.create({
  title: { fontFamily: fonts.heading, fontSize: 30, lineHeight: 38 },
  heading: { fontFamily: fonts.heading, fontSize: 20, lineHeight: 28 },
  word: { fontFamily: fonts.reading, fontSize: 18, lineHeight: 26 },
  body: { fontFamily: fonts.interface, fontSize: 16, lineHeight: 24 },
  button: { fontFamily: fonts.interfaceStrong, fontSize: 16, lineHeight: 24 },
  field: { fontFamily: fonts.interface, fontSize: 18 },
  tab: { fontFamily: fonts.interface, fontSize: 12, lineHeight: 16 },
  caption: { fontFamily: fonts.interface, fontSize: 14, lineHeight: 20 },
});
