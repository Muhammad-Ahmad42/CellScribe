"use client";

import { useEffect, useRef, useState } from "react";

import type { RejectStatus } from "@/lib/approvals";

export function useSendFocus(describedBy: string) {
  const secondary = useRef<HTMLButtonElement>(null);
  const onOpenAutoFocus = (event: Event) => {
    event.preventDefault();
    const dialog = event.target;
    if (dialog instanceof HTMLElement) {
      dialog.setAttribute("aria-describedby", describedBy);
    }
    secondary.current?.focus();
  };
  return { secondary, onOpenAutoFocus };
}

export function useSendWait(status: RejectStatus): boolean {
  const [expired, setExpired] = useState<RejectStatus | null>(null);
  useEffect(() => {
    if (status.kind !== "rate_limited") return;
    const timer = setTimeout(() => setExpired(status), status.seconds * 1000);
    return () => clearTimeout(timer);
  }, [status]);
  return status.kind === "rate_limited" && expired !== status;
}
// O6's first focus on the secondary, the choice that sends nothing (O6 §12), and the wait a 429 asks for before the primary works again.
