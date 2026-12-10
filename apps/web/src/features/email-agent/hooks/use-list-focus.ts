"use client";

import { useEffect, useRef } from "react";

export function useListFocus(
  complaintId: string | null,
  ready: boolean,
  idOf: (complaintId: string) => string,
) {
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (complaintId) {
      last.current = complaintId;
      return;
    }
    if (!ready || !last.current) return;
    const card = document.getElementById(idOf(last.current));
    last.current = null;
    card?.focus({ preventScroll: true });
  }, [complaintId, ready, idOf]);
}
// Returns focus to the card a person opened when they come back to the list (F8 §7), once the cards are there.
