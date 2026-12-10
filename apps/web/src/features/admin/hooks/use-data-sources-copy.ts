"use client";

import { useToast } from "@/lib/toasts";

type CopyWords = { copied: string; copyFailed: string };

export function useDataSourcesCopy(words: CopyWords) {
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
// Copies the mailbox address (J7 §7) and says so, or says to select it and copy it when the browser refuses.
