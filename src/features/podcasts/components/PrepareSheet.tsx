import Feather from '@expo/vector-icons/Feather';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import type { Episode } from '@/data';
import { strings } from '@/shared/strings';
import { spacing, useTheme } from '@/shared/theme';
import { AppText, Button } from '@/shared/ui';

import { STEPS, usePrepareEpisode } from '../hooks/usePrepareEpisode';
import type { PickedEpisode } from '../model/createEpisode';
import { describeEpisode } from '../model/format';
import { CallStatus } from './CallStatus';

interface PrepareSheetProps {
  picked: PickedEpisode;
  onReady: (episode: Episode) => void;
}

/** Gets one episode ready for listening, step by step. Closing the sheet stops it. */
export function PrepareSheet({ picked, onReady }: PrepareSheetProps) {
  const { state, step, start } = usePrepareEpisode(picked, onReady);
  return (
    <>
      <View>
        <AppText variant="heading" accessibilityLanguage="de">
          {picked.episode.title}
        </AppText>
        <AppText variant="caption" color="textSecondary">
          {describeEpisode(picked.episode)}
        </AppText>
      </View>
      {state.status === 'idle' && (
        <>
          <AppText color="textSecondary">{strings.podcasts.prepareHint}</AppText>
          <Button label={strings.podcasts.transcribe} onPress={start} />
        </>
      )}
      {state.status === 'busy' && (
        <>
          <View style={styles.steps} accessibilityLiveRegion="polite">
            {STEPS.map((name, index) => {
              const now = STEPS.indexOf(step);
              const progress = index < now ? 'done' : index === now ? 'current' : 'waiting';
              return (
                <StepLine key={name} label={strings.podcasts.steps[name]} progress={progress} />
              );
            })}
          </View>
          {!state.waking && <AppText color="textSecondary">{strings.podcasts.keepOpen}</AppText>}
        </>
      )}
      <CallStatus state={state} onRetry={start} quiet />
    </>
  );
}

interface StepLineProps {
  label: string;
  progress: 'done' | 'current' | 'waiting';
}

function StepLine({ label, progress }: StepLineProps) {
  const theme = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${label}, ${strings.podcasts.stepStates[progress]}`}
      style={styles.step}>
      <View style={styles.icon}>
        {progress === 'current' ? (
          <ActivityIndicator color={theme.primary} />
        ) : (
          <Feather
            name={progress === 'done' ? 'check' : 'circle'}
            size={20}
            color={progress === 'done' ? theme.primary : theme.textSecondary}
          />
        )}
      </View>
      <AppText color={progress === 'waiting' ? 'textSecondary' : 'text'}>{label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  steps: { gap: spacing.m },
  step: { flexDirection: 'row', alignItems: 'center', gap: spacing.m },
  icon: { width: 24, alignItems: 'center' },
});
