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
// When the stream's pause began (F4 §8): the instant the status turned paused, or null while updates flow.
