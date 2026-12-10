"use client";

import { now } from "@/lib/clock";
import type { ZoneClock } from "@/lib/format";
import { useWorkspace } from "@/lib/session";

const FALLBACK_ZONE = "UTC";

export function useZoneClock(workspaceId: string): ZoneClock {
  const zone = useWorkspace(workspaceId)?.time_zone ?? FALLBACK_ZONE;
  return { zone, now: now() };
}
// The workspace's zone from /v1/me and the one clock's reading, so a part's days and times are cut in that zone.
