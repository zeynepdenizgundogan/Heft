import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';

import type { TextRange } from '@/data';

interface Selected {
  range: TextRange | null;
  clear: () => void;
}

const NOTHING: Selected = { range: null, clear: () => undefined };

/** What is marked in the text now. Phones have no way to ask for it, so this is only on the web. */
export const useSelectedRange = (_area: RefObject<ComponentRef<typeof View> | null>): Selected => NOTHING;

/** Whether text is being marked, so letting go of a word must not open it. */
export const isMarking = () => false;
