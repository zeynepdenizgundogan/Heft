import { StyleSheet, View } from 'react-native';

import type { Glossary } from '@/data';
import { useAnnouncement } from '@/shared/lib/useAnnouncement';
import { strings } from '@/shared/strings';
import { spacing, useTheme } from '@/shared/theme';
import { AppText, Button, TextField } from '@/shared/ui';

import { useWordForm } from '../hooks/useWordForm';
import { lookUp, sentenceAt, type Paragraph } from '../model';

interface WordSheetProps {
  /** The text or episode the word is from. */
  textId: string;
  glossary: Glossary;
  paragraph: Paragraph;
  tokenIndex: number;
}

export function WordSheet({ textId, glossary, paragraph, tokenIndex }: WordSheetProps) {
  const theme = useTheme();
  const tapped = paragraph[tokenIndex]?.text ?? '';
  const entry = lookUp(tapped, glossary);
  const sentence = sentenceAt(paragraph, tokenIndex);
  const form = useWordForm({
    word: entry?.word ?? tapped,
    meaning: entry?.meaning ?? '',
    sentence: sentence.map((token) => token.text).join(''),
    textId,
  });
  useAnnouncement(form.failed ? strings.reader.saveFailed : null);
  // Where the sentence starts in the paragraph, to highlight the right one of two equal words.
  const sentenceStart = paragraph.findIndex(
    (token) => token.sentence === paragraph[tokenIndex]?.sentence,
  );
  return (
    <>
      <TextField
        label={strings.reader.wordLabel}
        value={form.word}
        onChangeText={form.setWord}
        accessibilityLanguage="de"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <TextField
        label={strings.reader.meaningLabel}
        value={form.meaning}
        onChangeText={form.setMeaning}
        placeholder={strings.reader.noMeaning}
      />
      <View style={styles.sentence}>
        <AppText variant="caption" color="textSecondary">
          {strings.reader.sentenceLabel}
        </AppText>
        <AppText variant="word" accessibilityLanguage="de">
          {sentence.map((token, index) => (
            <AppText
              key={index}
              variant="word"
              style={
                index === tokenIndex - sentenceStart && { backgroundColor: theme.highlight }
              }>
              {token.text}
            </AppText>
          ))}
        </AppText>
      </View>
      {form.failed && (
        <AppText color="error" accessibilityLiveRegion="assertive">
          {strings.reader.saveFailed}
        </AppText>
      )}
      <Button
        label={form.saved ? strings.reader.saved : strings.reader.save}
        disabled={!form.canSave}
        onPress={form.save}
      />
    </>
  );
}

const styles = StyleSheet.create({ sentence: { gap: spacing.xs } });
