import { useFonts } from 'expo-font';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { bundledContent } from '@content';
import { DataProvider, useOpenData } from '@/data';
import { AccountGate } from '@/features/account';
import { SyncProvider } from '@/features/sync';
import { strings } from '@/shared/strings';
import { fontAssets, useTheme } from '@/shared/theme';
import { EmptyState, Screen } from '@/shared/ui';

void SplashScreen.preventAutoHideAsync();

export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  useEffect(() => SplashScreen.hide(), []);
  return (
    <Screen title={strings.error.title}>
      <EmptyState
        title={strings.error.title}
        hint={strings.error.hint}
        action={{ label: strings.error.retry, onPress: () => void retry() }}
      />
    </Screen>
  );
}

export default function RootLayout() {
  const theme = useTheme();
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const data = useOpenData(bundledContent);
  // Without the fonts the app is still usable, so a font error does not stop it.
  const ready = (fontsLoaded || fontError !== null) && data !== null;

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  if (!ready) return null;
  return (
    <DataProvider data={data}>
      <StatusBar style="auto" />
      <AccountGate>
        <SyncProvider>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: theme.background },
            }}
          />
        </SyncProvider>
      </AccountGate>
    </DataProvider>
  );
}
