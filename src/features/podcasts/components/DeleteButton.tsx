import { useState } from 'react';

import type { ListedEpisode } from '@/data';
import { useReducedMotion } from '@/shared/lib/useReducedMotion';
import { strings } from '@/shared/strings';
import { AppText, BottomSheet, Button, IconButton } from '@/shared/ui';

import { useDeleteEpisode } from '../hooks/useDeleteEpisode';
import { useEpisodes } from '../hooks/useEpisodes';

interface DeleteButtonProps {
  episode: ListedEpisode;
  onDeleted: () => void;
}

/** Asks whether to delete only the download or the whole episode. */
export function DeleteButton(props: DeleteButtonProps) {
  const reducedMotion = useReducedMotion();
  const [asking, setAsking] = useState(false);
  return (
    <>
      <IconButton
        icon="trash-2"
        label={strings.listen.delete}
        color="textSecondary"
        onPress={() => setAsking(true)}
      />
      {asking && (
        <BottomSheet onClose={() => setAsking(false)} animated={!reducedMotion}>
          <DeleteChoices {...props} />
        </BottomSheet>
      )}
    </>
  );
}

function DeleteChoices({ episode, onDeleted }: DeleteButtonProps) {
  const { listen } = strings;
  // A download may have finished while the page was open.
  const onDevice = useEpisodes()?.find(({ id }) => id === episode.id)?.onDevice;
  const { deleting, removeDownload, removeEverywhere } = useDeleteEpisode(episode.id, onDeleted);
  return (
    <>
      <AppText variant="heading">{listen.deleteTitle}</AppText>
      {onDevice && (
        <>
          <AppText color="textSecondary">{listen.removeDownloadHint}</AppText>
          <Button
            kind="quiet"
            label={listen.removeDownload}
            disabled={deleting}
            onPress={removeDownload}
          />
        </>
      )}
      <AppText color="textSecondary">{listen.deleteEverywhereHint}</AppText>
      <Button label={listen.deleteEverywhere} disabled={deleting} onPress={removeEverywhere} />
    </>
  );
}
