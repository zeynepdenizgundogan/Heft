import { MARK_COLORS, type SavedSentence } from '@/data';
import { useAnnouncement } from '@/shared/lib/useAnnouncement';
import { AppText, Button, TextField } from '@/shared/ui';

import { useSentenceForm } from '../hooks/useSentenceForm';
import type { SentenceDraft } from '../model/savedSentence';
import { strings } from '../strings';
import { ColorChoice } from './ColorChoice';

/** A long part must not push the note and the button off the screen. */
const PREVIEW_LINES = 6;

interface SentenceSheetProps {
  sentence: SentenceDraft;
  /** The one in the notebook that is changed here. */
  old?: SavedSentence;
  onSaved?: () => void;
}

/** What was marked, with its color and note. */
export function SentenceSheet({ sentence, old, onSaved }: SentenceSheetProps) {
  const form = useSentenceForm(sentence, old);
  useAnnouncement(form.failed ? strings.failed : null);
  const save = async () => {
    if (await form.save()) onSaved?.();
  };
  return (
    <>
      <AppText variant="word" accessibilityLanguage="de" numberOfLines={old ? undefined : PREVIEW_LINES}>
        {sentence.text}
      </AppText>
      <AppText variant="caption" color="textSecondary">
        {strings.from(sentence.from)}
      </AppText>
      <ColorChoice options={MARK_COLORS} color={form.color} onPick={form.setColor} />
      <TextField
        label={strings.note}
        value={form.notes}
        onChangeText={form.setNotes}
        placeholder={strings.noteExample}
        multiline
      />
      {form.failed && (
        <AppText color="error" accessibilityLiveRegion="assertive">
          {strings.failed}
        </AppText>
      )}
      <Button
        label={old ? (form.saved ? strings.saved : strings.save) : strings.add}
        disabled={!form.canSave}
        onPress={save}
      />
    </>
  );
}
