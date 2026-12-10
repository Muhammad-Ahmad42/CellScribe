"use client";

import { useEffect, useState } from "react";

import { SECOND_MS } from "@/config/session";
import { useSessionClock } from "@/lib/session";

export function useNearSessionEnd(seconds: number): boolean {
  const { secondsLeft } = useSessionClock();
  const [near, setNear] = useState(false);
  if (!near && secondsLeft !== null && secondsLeft <= seconds) setNear(true);
  useEffect(() => {
    if (near || secondsLeft === null) return;
    const wait = (secondsLeft - seconds) * SECOND_MS;
    const handle = setTimeout(() => setNear(true), wait);
    return () => clearTimeout(handle);
  }, [near, secondsLeft, seconds]);
  return near;
}
// Turns on, and stays on, once the session is within the given seconds of its end, by its clock now or by a timer to that moment.
