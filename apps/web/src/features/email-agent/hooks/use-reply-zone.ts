"use client";

import { useMinuteClock } from "@/lib/clock/use-minute-clock";
import { useWorkspace } from "@/lib/session";

export function useReplyZone(workspaceId: string) {
  const zone = useWorkspace(workspaceId)?.time_zone ?? "UTC";
  return { zone, now: useMinuteClock() };
}
// F5's times (06 §12): the workspace's zone, and the minute clock for the waiting step.
