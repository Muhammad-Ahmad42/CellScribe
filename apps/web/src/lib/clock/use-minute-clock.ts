"use client";

import { useEffect, useState } from "react";

import { now } from "@/lib/clock/clock";

const MINUTE_MS = 60 * 1000;

export function useMinuteClock(): number {
  const [instant, setInstant] = useState(now);
  useEffect(() => {
    const timer = setInterval(() => setInstant(now()), MINUTE_MS);
    return () => clearInterval(timer);
  }, []);
  return instant;
}
// The clock the waiting times read, moved on once a minute so "waiting 2 h" stays true while the page is open (E7, D1, F5).
