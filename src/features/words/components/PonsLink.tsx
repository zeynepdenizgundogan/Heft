import Feather from '@expo/vector-icons/Feather';
import { Linking, Pressable, StyleSheet } from 'react-native';

import { strings } from '@/shared/strings';
import { spacing, TOUCH_TARGET, useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui';

import { dictionaryForm } from '../model/details';

const PONS = 'https://en.pons.com/translate/german-english/';

/** Opens the word on PONS's own site, outside Heft. */
export function PonsLink({ word }: { word: string }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={strings.word.openInPons}
      onPress={() => void Linking.openURL(PONS + encodeURIComponent(dictionaryForm(word)))}
      style={styles.link}>
      <AppText variant="button" color="primary">
        {strings.word.openInPons}
      </AppText>
      <Feather name="external-link" size={16} color={theme.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: {
    minHeight: TOUCH_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.s,
  },
});
