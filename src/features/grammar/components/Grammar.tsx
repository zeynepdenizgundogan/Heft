import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/shared/theme';
import { AppText } from '@/shared/ui';

import { findGrammar, type Topic } from '../model/findGrammar';
import { strings } from '../strings';
import { TopicRow } from './TopicRow';

/** What the grammar of a sentence is, each with an explanation that opens after a tap. */
export function Grammar({ text }: { text: string }) {
  const topics = useMemo(() => byTopic(text), [text]);
  const [open, setOpen] = useState<Topic | null>(null);
  return (
    <View style={styles.all}>
      <AppText variant="heading" accessibilityRole="header">
        {strings.title}
      </AppText>
      <AppText variant="caption" color="textSecondary">
        {topics.length > 0 ? strings.hint : strings.nothing}
      </AppText>
      {topics.map(({ topic, places }) => (
        <TopicRow
          key={topic}
          topic={topic}
          places={places}
          isOpen={topic === open}
          onPress={() => setOpen(topic === open ? null : topic)}
        />
      ))}
    </View>
  );
}

/** Each topic once, with all its places: "mit dem Bus", "zum Bahnhof". */
function byTopic(text: string) {
  const topics: { topic: Topic; places: string[] }[] = [];
  for (const { topic, words } of findGrammar(text)) {
    const place = words.join(' … ');
    const known = topics.find((one) => one.topic === topic);
    if (known) known.places.push(place);
    else topics.push({ topic, places: [place] });
  }
  return topics;
}

const styles = StyleSheet.create({ all: { gap: spacing.xs } });
