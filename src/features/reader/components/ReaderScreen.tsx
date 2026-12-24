import { useRouter } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MarkingArea, useMarks } from '@/features/sentences';
import { useGoBack } from '@/shared/lib/useGoBack';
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
  const marks = useMarks(textId);
  const { item, paragraphs, parts, fontSize, selection, select, clearSelection } = reader;
  const selectedParagraph = selection && paragraphs[selection.paragraph];
  const goBack = useGoBack('/library');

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
          <MarkingArea textId={item.id} from={item.title} parts={parts} bottomInset={insets.bottom}>
            <FlatList
              data={paragraphs}
              keyExtractor={(_, index) => String(index)}
              extraData={[selection, marks]}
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
                  marks={marks.get(index)}
                  onSelect={select}
                />
              )}
            />
          </MarkingArea>
        )}
      </View>
      {item !== null && selectedParagraph && (
        <BottomSheet onClose={clearSelection} animated={!reducedMotion}>
          <WordSheet
            textId={item.id}
            glossary={item.glossary}
            part={selection.paragraph}
            paragraph={selectedParagraph}
            tokenIndex={selection.token}
          />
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
