import { AccessibilityInfo } from "react-native";

export function announce(message: string): void {
  AccessibilityInfo.announceForAccessibility(message);
}
// Reads a short polite message to TalkBack, for changes that show no new text.
