import { useCallback } from "react";
import { AccessibilityInfo } from "react-native";
import { useTranslations } from "use-intl";

import { useSetWifiOnly } from "@/lib/sync/hooks";

export function useWifiOnlyToggle() {
  const t = useTranslations("sync.announce");
  const setWifiOnly = useSetWifiOnly();
  return useCallback(
    (on: boolean) => {
      setWifiOnly(on);
      AccessibilityInfo.announceForAccessibility(t(on ? "wifiOn" : "wifiOff"));
    },
    [setWifiOnly, t],
  );
}
// Turns "Upload on Wi-Fi only" on or off for this phone and says what changed.
