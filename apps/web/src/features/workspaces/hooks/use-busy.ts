"use client";

import { useRef, useState } from "react";

export function useBusy() {
  const [busy, show] = useState(false);
  const running = useRef(false);
  return {
    busy,
    isBusy: () => running.current,
    setBusy(next: boolean) {
      running.current = next;
      show(next);
    },
  };
}
// A form's busy state (B2 §7, B3 §7): shown, and readable at once, so a second press in the same moment sends nothing.
