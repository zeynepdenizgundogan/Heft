import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import type { ListedEpisode, Transcript } from '@/data';
import { ReaderHeader, useFontSize, WordSheet, type Paragraph } from '@/features/reader';
import { MarkingArea, useMarks } from '@/features/sentences';
import { useReducedMotion } from '@/shared/lib/useReducedMotion';
import { strings } from '@/shared/strings';
import { spacing } from '@/shared/theme';
import { AppText, BottomSheet } from '@/shared/ui';

import { useAudioSource } from '../hooks/useAudioSource';
import { useFollow } from '../hooks/useFollow';
import { usePlayback } from '../hooks/usePlayback';
import { sentenceAtTime } from '../model/sentenceAtTime';
import { DeleteButton } from './DeleteButton';
import { PlayerBar } from './PlayerBar';
import { SentenceRow } from './SentenceRow';

interface TranscriptPageProps {
  episode: ListedEpisode;
  transcript: Transcript;
  /** The words of each sentence. */
  paragraphs: Paragraph[];
  /** The audio on this device. Null when it has to come from the internet. */
  file: string | null;
  onBack: () => void;
}

export function TranscriptPage(props: TranscriptPageProps) {
  const { episode, transcript, paragraphs, file, onBack } = props;
  const reducedMotion = useReducedMotion();
  const { fontSize, canStep, changeFontSize } = useFontSize();
  const source = useAudioSource(episode, file);
  const playback = usePlayback(episode, source);
  const { interrupt, playFrom, play } = playback;
  const current = sentenceAtTime(transcript.sentences, playback.time);
  const { listProps, following, follow } = useFollow(current, {
    ready: fontSize !== null,
    animated: !reducedMotion,
    playing: playback.playing,
  });
  const [selection, setSelection] = useState<{ sentence: number; token: number } | null>(null);
  /** The sound stops while a word is open, and while the user marks something. */
  const wasPlaying = useRef(false);
  const pause = useCallback(() => {
    wasPlaying.current = interrupt() || wasPlaying.current;
  }, [interrupt]);
  // From then on the user decides again.
  useEffect(() => {
    if (playback.playing) wasPlaying.current = false;
  }, [playback.playing]);

  const select = useCallback(
    (sentence: number, token: number) => {
      pause();
      setSelection({ sentence, token });
    },
    [pause],
  );
  const closeWord = () => {
    setSelection(null);
    if (wasPlaying.current) play();
  };
  const marks = useMarks(episode.id);
  const parts = useMemo(() => transcript.sentences.map(({ text }) => text), [transcript]);
  const pauseWhileMarking = (marking: boolean) => {
    if (marking) pause();
    else if (wasPlaying.current && !selection) play();
  };
  const playSentence = useCallback(
    (seconds: number) => {
      follow();
      playFrom(seconds);
    },
    [follow, playFrom],
  );
  const playHere = () => {
    follow();
    play();
  };
  const selected = selection && paragraphs[selection.sentence];

  return (
    <>
      <ReaderHeader onBack={onBack} canStep={canStep} onChangeFontSize={changeFontSize}>
        <DeleteButton episode={episode} onDeleted={onBack} />
      </ReaderHeader>
      {fontSize !== null && (
        <MarkingArea
          textId={episode.id}
          from={`${episode.podcast} · ${episode.title}`}
          parts={parts}
          onMarking={pauseWhileMarking}>
          <FlatList
            {...listProps}
            data={transcript.sentences}
            keyExtractor={(_, index) => String(index)}
            extraData={[current, selection, fontSize, marks]}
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
                marks={marks.get(index)}
                onPlayFrom={playSentence}
                onSelect={select}
              />
            )}
          />
        </MarkingArea>
      )}
      <PlayerBar
        playback={{ ...playback, play: playHere }}
        problem={source.problem}
        onBackToCurrent={following ? null : follow}
      />
      {selected && (
        <BottomSheet onClose={closeWord} animated={!reducedMotion}>
          <WordSheet
            textId={episode.id}
            glossary={transcript.glossary}
            part={selection.sentence}
            paragraph={selected}
            tokenIndex={selection.token}
          />
        </BottomSheet>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  heading: { gap: spacing.xs, padding: spacing.l, paddingTop: spacing.s },
});
