"use client";

import { useState } from "react";

import { now } from "@/lib/clock";
import { useLiveStatus } from "@/lib/realtime";

export function usePausedAt(): number | null {
  const { paused } = useLiveStatus();
  const [at, setAt] = useState<number | null>(null);
  if (paused && at === null) setAt(now());
  if (!paused && at !== null) setAt(null);
  return paused ? at : null;
}
// When J21's live updates paused (J21 §8, as F4): the instant the stream's status turned paused, or null while updates flow.
