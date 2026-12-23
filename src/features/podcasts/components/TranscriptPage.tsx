import { useCallback, useRef, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import type { Episode, Transcript } from '@/data';
import { ReaderHeader, useFontSize, WordSheet, type Paragraph } from '@/features/reader';
import { useReducedMotion } from '@/shared/lib/useReducedMotion';
import { strings } from '@/shared/strings';
import { spacing } from '@/shared/theme';
import { AppText, BottomSheet, Button, IconButton } from '@/shared/ui';

import { useFollow } from '../hooks/useFollow';
import { usePlayback } from '../hooks/usePlayback';
import { sentenceAtTime } from '../model/sentenceAtTime';
import { PlayerBar } from './PlayerBar';
import { SentenceRow } from './SentenceRow';

interface TranscriptPageProps {
  episode: Episode;
  transcript: Transcript;
  /** The words of each sentence. */
  paragraphs: Paragraph[];
  uri: string;
  onBack: () => void;
  onDelete: () => void;
  deleting: boolean;
}

export function TranscriptPage(props: TranscriptPageProps) {
  const { episode, transcript, paragraphs, uri, onBack, onDelete, deleting } = props;
  const reducedMotion = useReducedMotion();
  const { fontSize, canStep, changeFontSize } = useFontSize();
  const playback = usePlayback(episode, uri);
  const { interrupt, playFrom } = playback;
  const current = sentenceAtTime(transcript.sentences, playback.time);
  const { listProps, following, follow } = useFollow(current, {
    ready: fontSize !== null,
    animated: !reducedMotion,
  });
  const [selection, setSelection] = useState<{ sentence: number; token: number } | null>(null);
  const [asking, setAsking] = useState(false);
  /** The sound stops while a word is open. */
  const goOn = useRef<() => void>(undefined);

  const select = useCallback(
    (sentence: number, token: number) => {
      goOn.current = interrupt();
      setSelection({ sentence, token });
    },
    [interrupt],
  );
  const closeWord = () => {
    setSelection(null);
    goOn.current?.();
  };
  const playSentence = useCallback(
    (seconds: number) => {
      follow();
      playFrom(seconds);
    },
    [follow, playFrom],
  );
  const selected = selection && paragraphs[selection.sentence];

  return (
    <>
      <ReaderHeader onBack={onBack} canStep={canStep} onChangeFontSize={changeFontSize}>
        <IconButton
          icon="trash-2"
          label={strings.listen.delete}
          color="textSecondary"
          onPress={() => setAsking(true)}
        />
      </ReaderHeader>
      {fontSize !== null && (
        <FlatList
          {...listProps}
          data={transcript.sentences}
          keyExtractor={(_, index) => String(index)}
          extraData={[current, selection, fontSize]}
          testID="transcript"
          ListHeaderComponent={
            <View style={styles.heading}>
              <AppText variant="title" accessibilityRole="header" accessibilityLanguage="de">
                {episode.title}
              </AppText>
              <AppText color="textSecondary">{strings.reader.hint}</AppText>
              <AppText variant="caption" color="textSecondary">
                {strings.listen.meanings}
              </AppText>
            </View>
          }
          renderItem={({ item, index }) => (
            <SentenceRow
              sentence={item}
              words={paragraphs[index] ?? []}
              index={index}
              fontSize={fontSize}
              current={index === current}
              selectedToken={selection?.sentence === index ? selection.token : null}
              onPlayFrom={playSentence}
              onSelect={select}
            />
          )}
        />
      )}
      <PlayerBar playback={playback} onBackToCurrent={following ? null : follow} />
      {selected && (
        <BottomSheet onClose={closeWord} animated={!reducedMotion}>
          <WordSheet
            textId={episode.id}
            glossary={transcript.glossary}
            paragraph={selected}
            tokenIndex={selection.token}
          />
        </BottomSheet>
      )}
      {asking && (
        <BottomSheet onClose={() => setAsking(false)} animated={!reducedMotion}>
          <AppText variant="heading">{strings.listen.deleteTitle}</AppText>
          <AppText color="textSecondary">{strings.listen.deleteHint}</AppText>
          <Button label={strings.listen.delete} disabled={deleting} onPress={onDelete} />
        </BottomSheet>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  heading: { gap: spacing.xs, padding: spacing.l, paddingTop: spacing.s },
});
