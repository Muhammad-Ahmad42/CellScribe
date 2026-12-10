"use client";

import { useEffect, useState } from "react";

import { now } from "@/lib/clock";

import { secondsLeft } from "../lib/verify-timing";

const TICK_MS = 1000;

export function useResendTimer(readyAt: number, since: number) {
  const [tick, setTick] = useState(() => now());
  const [counted, setCounted] = useState<number | null>(null);
  useEffect(() => {
    const timer = setInterval(() => setTick(now()), TICK_MS);
    return () => clearInterval(timer);
  }, []);
  const left = secondsLeft(readyAt, Math.max(tick, since));
  if (left > 0 && counted !== readyAt) setCounted(readyAt);
  return {
    left,
    ready: left === 0,
    announce: left === 0 && counted === readyAt,
  };
}
// A3's resend countdown (A3 §6, §12): seconds left each second, ready at 0, said once for each time that was counted down.
