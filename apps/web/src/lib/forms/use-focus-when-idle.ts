"use client";

import { useEffect, useRef } from "react";

export function useFocusWhenIdle<Field>(
  busy: boolean,
  focus: (field: Field) => void,
): (field: Field) => void {
  const wanted = useRef<Field | null>(null);
  useEffect(() => {
    if (busy || wanted.current === null) return;
    focus(wanted.current);
    wanted.current = null;
  });
  return (field) => {
    wanted.current = field;
  };
}
// Focus on a refused field once the form is no longer busy, since a disabled control takes no focus (B2 §8, B3 §8, O12 §12).
