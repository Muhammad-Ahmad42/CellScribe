"use client";

import { useState } from "react";

import { pluralTemplate } from "@/lib/format";

import type { QuarantineWords } from "../lib/quarantine-words";
import type { QuarantineItem } from "../schemas/quarantine-schema";

type Held = { ids: ReadonlySet<string>; message: string };

export function useHeldAnnouncement(
  items: readonly QuarantineItem[] | null,
  words: QuarantineWords,
): string {
  const [held, setHeld] = useState<Held | null>(null);
  if (!items) return held?.message ?? "";
  const ids = new Set(items.map(({ id }) => id));
  if (!held) {
    setHeld({ ids, message: "" });
    return "";
  }
  const added = items.filter(({ id }) => !held.ids.has(id)).length;
  if (added === 0) {
    if (ids.size !== held.ids.size) setHeld({ ...held, ids });
    return held.message;
  }
  const message = pluralTemplate(words.listAnnounce, added);
  setHeld({ ids, message });
  return message;
}
// F7's one polite line (F7 §12): "{n} new held emails" once when mail arrives, and nothing on the first load or when an email leaves.
