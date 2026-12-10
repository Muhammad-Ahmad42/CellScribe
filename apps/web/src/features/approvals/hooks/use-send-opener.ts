"use client";

import { useState } from "react";

import type { Approval } from "../schemas/approval-schema";

export type Sending = { item: Approval; neighbour: string | null };

export function useSendOpener() {
  const [sending, setSending] = useState<Sending | null>(null);
  return {
    sending,
    open: (item: Approval, neighbour: string | null) =>
      setSending({ item, neighbour }),
    done: () => setSending(null),
  };
}
// Holds the external reply O6 is open for on E7, and the card that takes focus when it leaves.
