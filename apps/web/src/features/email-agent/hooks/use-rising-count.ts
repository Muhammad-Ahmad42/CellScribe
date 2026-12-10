"use client";

import { useState } from "react";

type Held = { count: number | null; rose: boolean };

export function useRisingCount(count: number | null): boolean {
  const [held, setHeld] = useState<Held>({ count: null, rose: false });
  if (count !== null && held.count !== count) {
    const rose = held.count !== null && count > held.count;
    setHeld({ count, rose });
  }
  return held.rose;
}
// Whether a count went up after the first reading (F4 §8): only then does the failed banner announce itself as an alert.
