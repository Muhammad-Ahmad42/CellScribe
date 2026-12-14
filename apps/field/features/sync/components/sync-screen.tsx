import { useRouter } from "expo-router";
import { useEffect } from "react";
import { FlatList, RefreshControl, View } from "react-native";

import { Screen } from "@/components/screen";
import type { WaitingSession } from "@/lib/sync/queue-schema";
import { useDeviceSession } from "@/lib/session/hooks";
import { useLoadSync } from "@/lib/sync/hooks";

import { useSyncActions } from "../hooks/use-sync-actions";
import { useSyncView } from "../hooks/use-sync-queue";
import { useWifiOnlyToggle } from "../hooks/use-wifi-only-toggle";
import { SyncActionBar } from "./sync-action-bar";
import { SyncEmpty } from "./sync-empty";
import { SyncListFooter } from "./sync-list-footer";
import { SyncListHeader } from "./sync-list-header";
import { SyncNotice } from "./sync-notice";
import { SyncRow, type QueueRow } from "./sync-row";

export function SyncScreen() {
  const router = useRouter();
  const session = useDeviceSession();
  const { summary, queue, running, view } = useSyncView();
  const actions = useSyncActions();
  const toggleWifiOnly = useWifiOnlyToggle();
  const { loadQueue } = actions;
  const loadSync = useLoadSync();
  useEffect(() => {
    void loadSync();
    void loadQueue();
  }, [loadSync, loadQueue]);
  const blocked =
    view === "offline" || view === "stopped" || view === "loading";
  const rows: QueueRow[] =
    queue && view !== "loading"
      ? [
          ...queue.waiting.map((item) => ({
            key: item.session_id,
            session: item,
          })),
          ...queue.others.map((item) => ({ key: item.item_id, other: item })),
        ]
      : [];
  const openSession = (item: WaitingSession) =>
    router.push(`/visits/${item.visit_id}/sessions/${item.session_id}`);
  return (
    <Screen
      edges={["top"]}
      scroll={false}
      bar={
        <SyncActionBar
          view={view}
          running={running}
          onSync={() => void actions.runSync()}
        />
      }
    >
      <FlatList
        data={rows}
        keyExtractor={(row) => row.key}
        contentContainerClassName="grow px-4 pb-6 pt-8"
        ItemSeparatorComponent={() => <View className="h-2" />}
        refreshControl={
          <RefreshControl
            refreshing={running}
            onRefresh={() => void (blocked ? loadQueue() : actions.runSync())}
          />
        }
        ListHeaderComponent={
          <SyncListHeader
            view={view}
            summary={summary}
            queue={queue}
            workspace={session?.workspace.name ?? ""}
            zone={session?.workspace.zone ?? ""}
            onRetry={(itemId) => void actions.retryItem(itemId)}
            onCheckAgain={() => void actions.checkAgain()}
          />
        }
        ListEmptyComponent={view === "synced" ? <SyncEmpty /> : undefined}
        ListFooterComponent={
          view === "loading" ? undefined : (
            <SyncListFooter
              wifiOnly={summary?.wifi_only ?? null}
              onWifiOnly={toggleWifiOnly}
            />
          )
        }
        renderItem={({ item: row }) =>
          summary ? (
            <SyncRow row={row} summary={summary} onOpen={openSession} />
          ) : null
        }
      />
      <SyncNotice />
    </Screen>
  );
}
// K8 Sync queue: one FlatList with the summary, banners and failed items above the waiting rows, Sync now and a toast.
