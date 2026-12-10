"use client";

import { useToast } from "@/lib/toasts";

import type { SetupToastWords } from "../lib/setup-checklist-words";

export function useCopyAddress(words: SetupToastWords) {
  const { show } = useToast();
  return async (address: string) => {
    try {
      await navigator.clipboard.writeText(address);
      show({ tone: "status", message: words.copied });
    } catch {
      show({ tone: "alert", message: words.copyFailed });
    }
  };
}
// Copies the mailbox address to the clipboard (B5 §7) and says so, or says to select it when the browser refuses.
