import "./background";

import * as Device from "expo-device";

import { appVersion, dataSource } from "@/lib/config/app-config";
import { wipeDb } from "@/lib/db";
import { useSessionStore } from "@/lib/session/session-store";

import { configureSyncEngine } from "./engine/context";
import { onConnectionChange } from "./services/network.device";
import { useSyncQueueStore } from "./sync-queue-store";
import { useSyncStore } from "./sync-store";

const FOREGROUND_GAP_MS = 5 * 60 * 1000;

let timer: ReturnType<typeof setInterval> | null = null;
let unlisten: (() => void) | null = null;

async function syncNow(): Promise<void> {
  const problem = await useSyncStore.getState().syncNow();
  if (problem) useSyncQueueStore.getState().noteFailure(problem);
  else if (useSyncQueueStore.getState().queue)
    await useSyncQueueStore.getState().load();
}

export function startForegroundSync(): void {
  stopForegroundSync();
  void useSyncStore.getState().load();
  void syncNow();
  timer = setInterval(() => void syncNow(), FOREGROUND_GAP_MS);
  unlisten = onConnectionChange((connection) => {
    if (connection !== "none") void syncNow();
  });
}

export function stopForegroundSync(): void {
  if (timer) clearInterval(timer);
  unlisten?.();
  timer = null;
  unlisten = null;
}

export function registerSync(): () => void {
  configureSyncEngine({
    workspaceId: () => useSessionStore.getState().session?.workspace.id ?? null,
    device: () => ({
      model: Device.modelName ?? "Unknown phone",
      os: `${Device.osName ?? "Android"} ${Device.osVersion ?? ""}`.trim(),
      app_version: appVersion,
    }),
  });
  return useSessionStore.subscribe((state, previous) => {
    if (state.status === previous.status) return;
    if (state.status === "enrolled") startForegroundSync();
    if (previous.status !== "enrolled") return;
    stopForegroundSync();
    if (state.status === "signedOut") void wipeDb();
  });
}

if (dataSource === "http") registerSync();
// Starts the engine in live mode: sync at start, every 5 minutes and when the network returns; a wipe or sign-out deletes the store.
