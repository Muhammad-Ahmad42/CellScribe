"use client";

import { useToast } from "@/lib/toasts";

import type { AuditWords } from "../lib/audit-words";

export function useCopyHash(words: AuditWords) {
  const { show } = useToast();
  return async (hash: string) => {
    try {
      await navigator.clipboard.writeText(hash);
      show({ tone: "status", message: words.drawer.copied });
    } catch {
      show({ tone: "alert", message: words.drawer.copyFailed });
    }
  };
}
// Copies one hash to the clipboard (J14 §7): "Hash copied", or the alert to select and copy it by hand.
