import type { SyncSummary } from "@/lib/sync/sync-schema";

import type { SyncQueue, WaitingSession } from "@/lib/sync/queue-schema";

export type SyncView =
  | "loading"
  | "stopped"
  | "offline"
  | "uploading"
  | "failed"
  | "incomplete"
  | "synced"
  | "waitingForWifi"
  | "waiting";

export type RowState =
  "waiting" | "waitingForWifi" | "uploading" | "incomplete";

export const LOW_SPACE_BYTES = 200_000_000;
export const SILENT_AFTER_MS = 3 * 24 * 60 * 60 * 1000;

export function uploadsHeld(summary: SyncSummary): boolean {
  return summary.wifi_only && summary.connection !== "wifi";
}

export function deriveView(
  summary: SyncSummary | null,
  queue: SyncQueue | null,
  running: boolean,
): SyncView {
  if (!summary || !queue) return "loading";
  if (summary.state === "stopped") return "stopped";
  if (summary.connection === "none" || summary.state === "offline")
    return "offline";
  if (running || queue.waiting.some((item) => item.state === "uploading"))
    return "uploading";
  if (queue.failed.length > 0) return "failed";
  if (queue.waiting.some((item) => item.state === "incomplete"))
    return "incomplete";
  if (queue.waiting.length + queue.others.length === 0) return "synced";
  return uploadsHeld(summary) ? "waitingForWifi" : "waiting";
}

export function queuedState(summary: SyncSummary): RowState {
  return summary.connection !== "none" && uploadsHeld(summary)
    ? "waitingForWifi"
    : "waiting";
}

export function rowState(item: WaitingSession, summary: SyncSummary): RowState {
  if (item.state === "uploading") return "uploading";
  if (item.state === "incomplete") return "incomplete";
  return queuedState(summary);
}

export function isSilent(queue: SyncQueue): boolean {
  if (!queue.last_contact_at) return false;
  return (
    Date.parse(queue.read_at) - Date.parse(queue.last_contact_at) >=
    SILENT_AFTER_MS
  );
}

export function isLowOnSpace(summary: SyncSummary): boolean {
  return (
    summary.space_left_bytes !== null &&
    summary.space_left_bytes < LOW_SPACE_BYTES
  );
}

export function bytesWaiting(queue: SyncQueue): number {
  return (
    queue.waiting.reduce((sum, item) => sum + item.bytes_waiting, 0) +
    queue.others.reduce((sum, item) => sum + item.bytes, 0)
  );
}

export function minutesUntil(from: string, to: string | null): number {
  if (!to) return 1;
  return Math.max(1, Math.ceil((Date.parse(to) - Date.parse(from)) / 60_000));
}
// K8's view of the shared summary and its own queue: the screen state, each row's state, the silent and low-space checks.
