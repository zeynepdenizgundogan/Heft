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
}

export function TranscriptPage(props: TranscriptPageProps) {
  const { episode, transcript, paragraphs, uri, onBack, onDelete } = props;
  const reducedMotion = useReducedMotion();
  const { fontSize, canStep, changeFontSize } = useFontSize();
  const playback = usePlayback(episode, uri);
  const { play, pause, playFrom, playing } = playback;
  const current = sentenceAtTime(transcript.sentences, playback.time);
  const { list, following, follow, stopFollowing, onScrollToIndexFailed } = useFollow(
    current,
    !reducedMotion,
  );
  const [selection, setSelection] = useState<{ sentence: number; token: number } | null>(null);
  const [deleting, setDeleting] = useState(false);
  /** The sound stops while a word is open, and goes on only if it was playing before. */
  const goOn = useRef(false);

  const select = useCallback(
    (sentence: number, token: number) => {
      goOn.current = playing;
      pause();
      setSelection({ sentence, token });
    },
    [playing, pause],
  );
  const closeWord = () => {
    setSelection(null);
    if (goOn.current) play();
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
          onPress={() => setDeleting(true)}
        />
      </ReaderHeader>
      {fontSize !== null && (
        <FlatList
          ref={list}
          data={transcript.sentences}
          keyExtractor={(_, index) => String(index)}
          extraData={[current, selection, fontSize]}
          testID="transcript"
          onTouchMove={stopFollowing}
          onScrollToIndexFailed={onScrollToIndexFailed}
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
      {deleting && (
        <BottomSheet onClose={() => setDeleting(false)} animated={!reducedMotion}>
          <AppText variant="heading">{strings.listen.deleteTitle}</AppText>
          <AppText color="textSecondary">{strings.listen.deleteHint}</AppText>
          <Button label={strings.listen.delete} onPress={onDelete} />
        </BottomSheet>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  heading: { gap: spacing.xs, padding: spacing.l, paddingTop: spacing.s },
});
