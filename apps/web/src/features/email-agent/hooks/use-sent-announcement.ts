"use client";

import { useState } from "react";

import { pluralTemplate } from "@/lib/format";

import type { SentWords } from "../lib/sent-replies-words";

type Held = { key: string; exported: string; message: string };

export function useSentAnnouncement(
  count: number | null,
  key: string,
  exported: string,
  words: SentWords,
): string {
  const [held, setHeld] = useState<Held | null>(null);
  if (count === null) return held?.message ?? "";
  if (!held) {
    setHeld({ key, exported, message: "" });
    return "";
  }
  if (held.exported !== exported) {
    setHeld({ key, exported, message: exported });
    return exported;
  }
  if (held.key === key) return held.message;
  const message = pluralTemplate(words.foot.showing, count);
  setHeld({ key, exported, message });
  return message;
}
// F6's one polite line (F6 §12): the count after a filter change, "Export ready" after an export, and nothing on the first load.
