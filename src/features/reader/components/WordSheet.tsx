import type { Glossary } from '@/data';
import { ColorChoice, WITH_NONE } from '@/features/sentences';
import { GermanWord, NotesField, PonsLink, useLookUp, WordInfo } from '@/features/words';
import { useAnnouncement } from '@/shared/lib/useAnnouncement';
import { strings } from '@/shared/strings';
import { AppText, Button, TextField } from '@/shared/ui';

import { useWordForm } from '../hooks/useWordForm';
import { explain, lookUp, sentenceAt, startsOf, wordsToAsk, type Paragraph } from '../model';

interface WordSheetProps {
  /** The text or episode the word is from. */
  textId: string;
  glossary: Glossary;
  /** Which paragraph or sentence of it this is. */
  part: number;
  paragraph: Paragraph;
  tokenIndex: number;
  /** Whether the text can show a color. The pages of a book can't yet. */
  canColor?: boolean;
}

export function WordSheet({
  textId,
  glossary,
  part,
  paragraph,
  tokenIndex,
  canColor = true,
}: WordSheetProps) {
  const tapped = paragraph[tokenIndex]?.text ?? '';
  const short = lookUp(tapped, glossary);
  const sentence = sentenceAt(paragraph, tokenIndex);
  const index =
    tokenIndex - paragraph.findIndex((token) => token.sentence === paragraph[tokenIndex]?.sentence);
  const { busy, found, problem } = useLookUp(wordsToAsk(sentence, index, glossary));
  const explained = found && explain(sentence, index, glossary, found);
  const start = startsOf(paragraph)[tokenIndex] ?? 0;
  const place = {
    textId,
    start: { part, offset: start },
    end: { part, offset: start + tapped.length },
  };
  const form = useWordForm(
    { word: short?.word ?? tapped, meaning: short?.meaning ?? '', place },
    explained,
    busy,
  );
  useAnnouncement(form.failed ? strings.reader.saveFailed : null);
  return (
    <>
      {explained && (
        <>
          <GermanWord word={explained.word} variant="heading" />
          <WordInfo details={explained.details} here={explained.here} />
        </>
      )}
      {!explained && busy && (
        <>
          <GermanWord word={form.word} variant="heading" />
          <AppText>{form.meaning}</AppText>
        </>
      )}
      {!explained && !busy && (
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
        </>
      )}
      {(busy || problem) && (
        <AppText color="textSecondary" accessibilityLiveRegion="polite">
          {problem ?? strings.word.busy}
        </AppText>
      )}
      <PonsLink word={explained?.word ?? form.word} />
      {canColor && <ColorChoice options={WITH_NONE} color={form.color} onPick={form.setColor} />}
      <NotesField notes={form.notes} onChange={form.setNotes} />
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
