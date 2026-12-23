import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Session } from '@/data';
import { useAnnouncement } from '@/shared/lib/useAnnouncement';
import { strings } from '@/shared/strings';
import { spacing } from '@/shared/theme';
import { AppText, Button, Checkbox, IconButton, TextField } from '@/shared/ui';

import { useAccountForm } from '../hooks/useAccountForm';
import { NotebookCover } from './NotebookCover';

interface AccountPageProps {
  /** The user did not log out, but has to log in again. */
  expired: boolean;
  onEnter: (session: Session, stay: boolean) => Promise<void>;
}

export function AccountPage({ expired, onEnter }: AccountPageProps) {
  const form = useAccountForm(onEnter);
  const { isNew, problem } = form;
  const [visible, setVisible] = useState(false);
  const texts = isNew ? strings.account.signUp : strings.account.logIn;
  const intro = expired && !isNew ? strings.account.expired : texts.intro;
  useAnnouncement(problem?.text ?? null);
  return (
    <NotebookCover>
      <View style={styles.heading}>
        <AppText variant="title" accessibilityRole="header">
          {strings.account.title}
        </AppText>
        <AppText color="textSecondary">{intro}</AppText>
      </View>
      <TextField
        label={strings.account.email}
        value={form.email}
        onChangeText={form.setEmail}
        problem={problem?.field === 'email' ? problem.text : undefined}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
      />
      <TextField
        label={strings.account.password}
        value={form.password}
        onChangeText={form.setPassword}
        onSubmitEditing={form.submit}
        problem={problem?.field === 'password' ? problem.text : undefined}
        hint={isNew ? strings.account.passwordHint : undefined}
        accessory={
          <IconButton
            icon={visible ? 'eye-off' : 'eye'}
            label={visible ? strings.account.hidePassword : strings.account.showPassword}
            color="textSecondary"
            onPress={() => setVisible(!visible)}
          />
        }
        secureTextEntry={!visible}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete={isNew ? 'new-password' : 'current-password'}
        returnKeyType="go"
      />
      <Checkbox
        label={strings.account.stay}
        hint={strings.account.stayHint}
        checked={form.stay}
        onChange={form.setStay}
      />
      <Button
        label={form.busy ? texts.busy : texts.submit}
        disabled={form.busy}
        onPress={form.submit}
      />
      <Button kind="link" label={texts.other} disabled={form.busy} onPress={form.switchPage} />
    </NotebookCover>
  );
}

const styles = StyleSheet.create({ heading: { gap: spacing.xs } });
