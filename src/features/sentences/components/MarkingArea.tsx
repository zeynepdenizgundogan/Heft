import { useEffect, useEffectEvent, useRef, useState, type ComponentRef, type PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { useReducedMotion } from '@/shared/lib/useReducedMotion';
import { spacing, useTheme } from '@/shared/theme';
import { BottomSheet, Button } from '@/shared/ui';

import { useSelectedRange } from '../hooks/useSelectedRange';
import { snapToWords, textIn } from '../model/marks';
import type { SentenceDraft } from '../model/savedSentence';
import { strings } from '../strings';
import { SentenceSheet } from './SentenceSheet';

interface MarkingAreaProps {
  textId: string;
  /** The title to keep with a sentence. */
  from: string;
  /** The words of each part, in the order of the page. Each part has `markablePart(index)`. */
  parts: string[];
  /** The room the phone needs below, when there is nothing else at the bottom. */
  bottomInset?: number;
  /** Tells whether the user is marking something now, but not when they leave the page. */
  onMarking?: (marking: boolean) => void;
}

/** Around a text: what the user marks in it can be added to the notebook. */
export function MarkingArea(props: PropsWithChildren<MarkingAreaProps>) {
  const { textId, from, parts, bottomInset = 0, onMarking, children } = props;
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const area = useRef<ComponentRef<typeof View>>(null);
  const { range, clear } = useSelectedRange(area);
  const [draft, setDraft] = useState<SentenceDraft | null>(null);
  const marked = range && snapToWords(range, parts);
  const marking = marked !== null || draft !== null;

  const tell = useEffectEvent((now: boolean) => onMarking?.(now));
  useEffect(() => tell(marking), [marking]);

  const open = () => {
    if (!marked) return;
    setDraft({ text: textIn(marked, parts), from, mark: { textId, color: 'yellow', ...marked } });
    clear();
  };
  return (
    <>
      <View ref={area} style={styles.area}>
        {children}
      </View>
      {marked && !draft && (
        <View
          style={[
            styles.bar,
            {
              backgroundColor: theme.surface,
              borderTopColor: theme.rule,
              paddingBottom: spacing.m + bottomInset,
            },
          ]}>
          <Button label={strings.add} onPress={open} />
        </View>
      )}
      {draft && (
        <BottomSheet onClose={() => setDraft(null)} animated={!reducedMotion}>
          <SentenceSheet sentence={draft} onSaved={() => setDraft(null)} />
        </BottomSheet>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  area: { flex: 1 },
  bar: { padding: spacing.m, borderTopWidth: 1 },
});
