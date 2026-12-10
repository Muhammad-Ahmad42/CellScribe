"use client";

import { useEffect, useState } from "react";

const SETTLE_MS = 2000;
const IDLE_TIMEOUT_MS = 1500;

export function useIdleReady(settle = SETTLE_MS): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let idle: number | undefined;
    const done = () => setReady(true);
    const wait = window.setTimeout(() => {
      if (typeof window.requestIdleCallback === "function") {
        idle = window.requestIdleCallback(done, { timeout: IDLE_TIMEOUT_MS });
      } else {
        done();
      }
    }, settle);
    return () => {
      window.clearTimeout(wait);
      if (idle !== undefined) window.cancelIdleCallback?.(idle);
    };
  }, [settle]);
  return ready;
}
// True once the page has settled and the browser is idle, so decorative code is fetched last: a settling wait, then an idle callback.
