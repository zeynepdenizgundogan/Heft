import type { SavedWord } from '@/data';
import { useAnnouncement } from '@/shared/lib/useAnnouncement';
import { strings } from '@/shared/strings';
import { AppText, Button } from '@/shared/ui';

import { useLookUp } from '../hooks/useLookUp';
import { useNotes } from '../hooks/useNotes';
import { detailsOf, dictionaryForm } from '../model/details';
import { GermanWord } from './GermanWord';
import { NotesField } from './NotesField';
import { PonsLink } from './PonsLink';
import { WordInfo } from './WordInfo';

/** Everything about a word in the notebook. Words from before the dictionary are looked up. */
export function SavedWordSheet({ word }: { word: SavedWord }) {
  const { busy, found, problem } = useLookUp(word.details ? [] : [dictionaryForm(word.word)]);
  const details = word.details ?? (found && detailsOf(word, found));
  const { notes, setNotes, saved, canSave, failed, save } = useNotes(word);
  useAnnouncement(failed ? strings.reader.saveFailed : null);
  return (
    <>
      <GermanWord word={word.word} variant="heading" />
      {/* Looked up now, so the meaning may be the user's own. */}
      {!word.details && <AppText>{word.meaning || strings.words.noMeaning}</AppText>}
      {details && <WordInfo details={details} />}
      {(busy || problem) && (
        <AppText color="textSecondary" accessibilityLiveRegion="polite">
          {problem ?? strings.word.busy}
        </AppText>
      )}
      <PonsLink word={word.word} />
      <NotesField notes={notes} onChange={setNotes} />
      {failed && (
        <AppText color="error" accessibilityLiveRegion="assertive">
          {strings.reader.saveFailed}
        </AppText>
      )}
      <Button
        label={saved && notes.trim() !== '' ? strings.word.notesSaved : strings.word.saveNotes}
        disabled={!canSave}
        onPress={save}
      />
    </>
  );
}
