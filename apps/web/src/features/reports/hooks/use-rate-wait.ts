"use client";

import { useEffect, useState } from "react";

export function useRateWait<B extends { stop: string }>(
  banner: B | null,
  seconds: number,
): boolean {
  const [done, setDone] = useState<B | null>(null);
  useEffect(() => {
    if (banner?.stop !== "wait") return;
    const timer = setTimeout(() => setDone(banner), seconds * 1000);
    return () => clearTimeout(timer);
  }, [banner, seconds]);
  return banner?.stop === "wait" && done !== banner;
}
// The wait after a 429: true until the seconds the server named have passed, so the primary waits.
