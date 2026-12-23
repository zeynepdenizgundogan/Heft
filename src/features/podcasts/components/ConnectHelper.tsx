import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAnnouncement } from '@/shared/lib/useAnnouncement';
import { strings } from '@/shared/strings';
import { spacing } from '@/shared/theme';
import { AppText, Button, TextField } from '@/shared/ui';

import { explain } from '../model/explain';

interface ConnectHelperProps {
  onConnect: (token: string) => void;
  connecting: boolean;
  error: unknown;
}

/** Asks once for the token that opens the owner's podcast helper. */
export function ConnectHelper({ onConnect, connecting, error }: ConnectHelperProps) {
  const [token, setToken] = useState('');
  const problem = error ? explain(error) : null;
  useAnnouncement(problem);
  return (
    <View style={styles.form}>
      <AppText variant="heading">{strings.podcasts.connectTitle}</AppText>
      <AppText color="textSecondary">{strings.podcasts.connectHint}</AppText>
      <TextField
        label={strings.podcasts.token}
        value={token}
        onChangeText={setToken}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
      />
      {problem && (
        <AppText color="error" accessibilityLiveRegion="assertive">
          {problem}
        </AppText>
      )}
      <Button
        label={connecting ? strings.podcasts.busy : strings.podcasts.connect}
        disabled={connecting || token.trim() === ''}
        onPress={() => onConnect(token)}
      />
    </View>
  );
}

const styles = StyleSheet.create({ form: { gap: spacing.l, paddingHorizontal: spacing.l } });
