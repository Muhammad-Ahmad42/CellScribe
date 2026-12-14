import { useCallback } from "react";
import { AccessibilityInfo } from "react-native";
import { useTranslations } from "use-intl";

import { useRefreshSession } from "@/lib/session/hooks";
import { useLoadSync, useSyncNow } from "@/lib/sync/hooks";
import {
  useLoadQueue,
  useNoteSyncFailure,
  useRetryItem,
  useSettleQueue,
} from "@/lib/sync/queue-hooks";

const STOPS = new Set(["/problems/device-revoked", "/problems/forbidden"]);

export function useSyncActions() {
  const t = useTranslations("sync");
  const syncNow = useSyncNow();
  const loadSync = useLoadSync();
  const refreshSession = useRefreshSession();
  const settle = useSettleQueue();
  const noteFailure = useNoteSyncFailure();
  const retry = useRetryItem();
  const loadQueue = useLoadQueue();

  const runSync = useCallback(async () => {
    const problem = await syncNow();
    if (!problem) {
      await settle();
      AccessibilityInfo.announceForAccessibility(t("announce.synced"));
      return;
    }
    if (STOPS.has(problem.type)) return void refreshSession();
    noteFailure(problem);
  }, [syncNow, settle, refreshSession, noteFailure, t]);

  const retryItem = useCallback(
    async (itemId: string) => {
      const problem = await retry(itemId);
      if (problem && STOPS.has(problem.type)) void refreshSession();
    },
    [retry, refreshSession],
  );

  const checkAgain = useCallback(async () => {
    await refreshSession();
    await Promise.all([loadSync(), loadQueue()]);
  }, [refreshSession, loadSync, loadQueue]);

  return { runSync, retryItem, checkAgain, loadQueue };
}
// K8's actions over the shared sync hooks and its own queue: sync now, retry one item, and check again.
