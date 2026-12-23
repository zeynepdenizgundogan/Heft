import type { PropsWithChildren } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radius, spacing, useTheme } from '@/shared/theme';

const SPINE_WIDTH = 14;
const LABEL_WIDTH = 400;

/** A closed school notebook. What is on its label is up to the caller. */
export function NotebookCover({ children }: PropsWithChildren) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.cover, { backgroundColor: theme.cover }]}>
      <View style={[styles.spine, { backgroundColor: theme.spine }]} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.middle,
          { paddingTop: spacing.l + insets.top, paddingBottom: spacing.l + insets.bottom },
        ]}>
        <View style={[styles.label, { backgroundColor: theme.coverLabel }]}>
          {/* As a form, password managers recognize it. */}
          <View role="form" style={[styles.frame, { borderColor: theme.primary }]}>
            {children}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  cover: { flex: 1 },
  spine: { position: 'absolute', top: 0, bottom: 0, left: 0, width: SPINE_WIDTH },
  middle: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: SPINE_WIDTH + spacing.l,
    paddingRight: spacing.l,
  },
  label: { width: '100%', maxWidth: LABEL_WIDTH, padding: spacing.s, borderRadius: radius.card },
  frame: {
    gap: spacing.l,
    paddingHorizontal: spacing.l,
    paddingVertical: spacing.xl,
    borderWidth: 1.5,
    borderRadius: radius.control,
  },
});
