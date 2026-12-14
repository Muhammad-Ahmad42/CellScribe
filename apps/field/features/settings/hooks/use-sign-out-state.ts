import { useHasCapability } from "@/lib/session/hooks";
import { useSyncSummary } from "@/lib/sync/hooks";

import { useAccessChanged, useIsConnected } from "./use-settings";

export type SignOutBanner = "waiting" | "failed" | "accessBlocked" | null;
export type SignOutReason =
  "syncFirst" | "cantSyncYet" | "needsConnection" | null;

export type SignOutState = {
  banner: SignOutBanner;
  count: number;
  showSyncNow: boolean;
  showOpenQueue: boolean;
  wifiHold: boolean;
  reason: SignOutReason;
  accessChanged: boolean;
  connected: boolean;
};

export function useSignOutState(): SignOutState {
  const summary = useSyncSummary();
  const connected = useIsConnected();
  const canSync = useHasCapability("field_sessions.record");
  const accessChanged = useAccessChanged() || summary?.state === "stopped";
  const waiting = summary?.waiting_count ?? 0;
  const failed = summary?.failed_count ?? 0;
  const pending = waiting + failed;
  const banner: SignOutBanner =
    pending === 0
      ? null
      : accessChanged
        ? "accessBlocked"
        : failed > 0
          ? "failed"
          : "waiting";
  const syncReason: SignOutReason =
    banner === "accessBlocked" ? "cantSyncYet" : banner ? "syncFirst" : null;
  return {
    banner,
    count:
      banner === "waiting" ? waiting : banner === "failed" ? failed : pending,
    showSyncNow: banner === "waiting" && canSync,
    showOpenQueue: banner === "failed",
    wifiHold:
      banner === "waiting" &&
      !!summary?.wifi_only &&
      summary.connection !== "wifi",
    reason: syncReason ?? (connected ? null : "needsConnection"),
    accessChanged,
    connected,
  };
}
// Works out what the sign-out section shows: the banner for waiting, failed or blocked items, its action, and why "Sign out" is disabled.
