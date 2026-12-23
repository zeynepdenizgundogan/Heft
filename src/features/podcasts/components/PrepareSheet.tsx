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
            {STEPS.map((name, index) => (
              <StepLine
                key={name}
                label={strings.podcasts.steps[name]}
                place={Math.sign(index - STEPS.indexOf(step))}
              />
            ))}
          </View>
          {!state.waking && <AppText color="textSecondary">{strings.podcasts.keepOpen}</AppText>}
        </>
      )}
      <CallStatus state={state} onRetry={start} quiet />
    </>
  );
}

/** `place` is negative for a finished step, 0 for the current one and positive for later ones. */
function StepLine({ label, place }: { label: string; place: number }) {
  const theme = useTheme();
  const { done, current, waiting } = strings.podcasts.stepStates;
  return (
    <View
      accessible
      accessibilityLabel={`${label}, ${place < 0 ? done : place === 0 ? current : waiting}`}
      style={styles.step}>
      <View style={styles.icon}>
        {place === 0 ? (
          <ActivityIndicator color={theme.primary} />
        ) : (
          <Feather
            name={place < 0 ? 'check' : 'circle'}
            size={20}
            color={place < 0 ? theme.primary : theme.textSecondary}
          />
        )}
      </View>
      <AppText color={place > 0 ? 'textSecondary' : 'text'}>{label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  steps: { gap: spacing.m },
  step: { flexDirection: 'row', alignItems: 'center', gap: spacing.m },
  icon: { width: 24, alignItems: 'center' },
});
