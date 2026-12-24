import Feather from '@expo/vector-icons/Feather';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { strings } from '@/shared/strings';
import { typography, useTheme } from '@/shared/theme';

/** Room for a 44 pt target with an icon and a label. */
const TAB_BAR_HEIGHT = 60;

const TABS = [
  { name: 'index', title: strings.tabs.today, icon: 'sun' },
  { name: 'library', title: strings.tabs.library, icon: 'book-open' },
  { name: 'notebook', title: strings.tabs.notebook, icon: 'columns' },
] as const;

export default function TabsLayout() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarStyle: {
          height: TAB_BAR_HEIGHT + insets.bottom,
          backgroundColor: theme.surface,
          borderTopColor: theme.rule,
        },
        tabBarLabelStyle: typography.tab,
        // Like the system tab bar on iOS: its height is fixed, so its labels are too.
        tabBarAllowFontScaling: false,
      }}>
      {TABS.map(({ name, title, icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ focused }) => (
              <Feather
                name={icon}
                size={22}
                color={focused ? theme.primary : theme.textSecondary}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
