import { useRouter } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useReducedMotion } from '@/shared/lib/useReducedMotion';
import { strings } from '@/shared/strings';
import { MAX_CONTENT_WIDTH, spacing, useTheme } from '@/shared/theme';
import { AppText, BottomSheet, EmptyState } from '@/shared/ui';

import { useReader } from '../hooks/useReader';
import { ParagraphView } from './ParagraphView';
import { ReaderHeader } from './ReaderHeader';
import { WordSheet } from './WordSheet';

export function ReaderScreen({ textId }: { textId: string }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const reader = useReader(textId);
  const { item, paragraphs, fontSize, selection, select, clearSelection } = reader;
  const selectedParagraph = selection && paragraphs[selection.paragraph];
  // After a reload there is no previous screen to go back to.
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/library'));

  return (
    <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <View style={styles.content}>
        <ReaderHeader
          onBack={goBack}
          canStep={reader.canStep}
          onChangeFontSize={reader.changeFontSize}
        />
        {item === null && (
          <View style={styles.padded}>
            <EmptyState
              title={strings.reader.missing}
              hint={strings.reader.missingHint}
              action={{
                label: strings.today.openLibrary,
                onPress: () => router.replace('/library'),
              }}
            />
          </View>
        )}
        {item !== null && fontSize !== null && (
          <FlatList
            data={paragraphs}
            keyExtractor={(_, index) => String(index)}
            extraData={selection}
            ItemSeparatorComponent={ParagraphGap}
            contentContainerStyle={[
              styles.padded,
              { paddingBottom: spacing.xxl + insets.bottom },
            ]}
            ListHeaderComponent={
              <View style={styles.heading}>
                <AppText variant="title" accessibilityRole="header" accessibilityLanguage="de">
                  {item.title}
                </AppText>
                <AppText color="textSecondary">{strings.reader.hint}</AppText>
              </View>
            }
            renderItem={({ item: paragraph, index }) => (
              <ParagraphView
                paragraph={paragraph}
                index={index}
                fontSize={fontSize}
                selectedToken={selection?.paragraph === index ? selection.token : null}
                onSelect={select}
              />
            )}
          />
        )}
      </View>
      {item !== null && selectedParagraph && (
        <BottomSheet onClose={clearSelection} animated={!reducedMotion}>
          <WordSheet textId={item.id} glossary={item.glossary} paragraph={selectedParagraph} tokenIndex={selection.token} />
        </BottomSheet>
      )}
    </View>
  );
}

function ParagraphGap() {
  return <View style={styles.gap} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flex: 1, width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' },
  padded: { paddingHorizontal: spacing.l },
  gap: { height: spacing.xl },
  heading: { gap: spacing.xs, paddingTop: spacing.s, paddingBottom: spacing.l },
});
