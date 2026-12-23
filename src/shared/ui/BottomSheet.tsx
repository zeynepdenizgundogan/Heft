import { type PropsWithChildren } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { strings } from '../strings';
import { MAX_CONTENT_WIDTH, radius, spacing, useTheme } from '../theme';

interface BottomSheetProps {
  onClose: () => void;
  /** Pass false when the user prefers reduced motion. */
  animated: boolean;
}

/** Render it to open it, remove it to close it. */
export function BottomSheet({ onClose, animated, children }: PropsWithChildren<BottomSheetProps>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal
      transparent
      animationType={animated ? 'fade' : 'none'}
      onRequestClose={onClose}
      supportedOrientations={['portrait', 'landscape']}>
      <KeyboardAvoidingView behavior="padding" style={styles.container}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={strings.common.close}
          onPress={onClose}
          style={[StyleSheet.absoluteFill, { backgroundColor: theme.backdrop }]}
        />
        <View style={[styles.sheet, { backgroundColor: theme.surface }]}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[styles.content, { paddingBottom: spacing.l + insets.bottom }]}>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    maxHeight: '85%',
    alignSelf: 'center',
    borderTopLeftRadius: radius.card,
    borderTopRightRadius: radius.card,
  },
  content: { padding: spacing.l, gap: spacing.l },
});
