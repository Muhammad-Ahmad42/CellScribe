"use client";

import type { LiveEventType } from "@/lib/realtime";
import { useRead } from "@/lib/reads";
import { useScopedStore } from "@/lib/store";

import { createChangeStore } from "../store/change-detail-store";

export const VERIFICATION_EVENTS: readonly LiveEventType[] = [
  "job.progress",
  "reset",
];

export function useChange(workspaceId: string, changeId: string) {
  const key = `changes.detail:${changeId}`;
  const create = () => createChangeStore(workspaceId, changeId);
  const store = useScopedStore(key, create);
  const read = useRead({ key, events: VERIFICATION_EVENTS, create });
  return { ...read, store };
}
// D10's change read (D10 §6, §9): its own store, reloaded on a comparison's job progress or a reset of the stream.
