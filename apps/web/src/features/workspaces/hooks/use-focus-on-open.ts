"use client";

import { type RefObject, useEffect } from "react";

export function useFocusOnOpen(target: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      target.current?.focus({ preventScroll: true }),
    );
    return () => cancelAnimationFrame(frame);
  }, [target]);
}
// Moves focus to one element a frame after an overlay's content mounts, after the overlay's own first focus (O1 §12).
