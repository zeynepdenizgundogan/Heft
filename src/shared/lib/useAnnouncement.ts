import { useEffect } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/** Reads a new message aloud on iOS, which has no live regions. Null says nothing. */
export function useAnnouncement(message: string | null) {
  useEffect(() => {
    if (Platform.OS === 'ios' && message) AccessibilityInfo.announceForAccessibility(message);
  }, [message]);
}
