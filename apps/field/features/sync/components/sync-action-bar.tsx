import { useTranslations } from "use-intl";

import { ActionBar } from "@/components/action-bar";

import type { SyncView } from "../lib/sync-view";

type SyncActionBarProps = {
  view: SyncView;
  running: boolean;
  onSync: () => void;
};

export function SyncActionBar({ view, running, onSync }: SyncActionBarProps) {
  const t = useTranslations("sync");
  const reason =
    view === "offline"
      ? t("hint.offline")
      : view === "stopped"
        ? t("hint.stopped")
        : undefined;
  return (
    <ActionBar
      primary={{
        label: running ? t("action.syncing") : t("action.syncNow"),
        loading: running,
        disabled: reason !== undefined || view === "loading",
        reason,
        onPress: onSync,
      }}
      hint={view === "waitingForWifi" ? t("hint.wifi") : undefined}
    />
  );
}
// K8's action bar: "Sync now", its loading form while syncing, and the hint when it is held or can't run.
