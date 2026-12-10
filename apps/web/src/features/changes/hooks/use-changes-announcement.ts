"use client";

import { useState } from "react";

import { pluralTemplate } from "@/lib/format";

import type { ChangesWords } from "../lib/changes-words";
import type { ChangeList } from "../store/changes-list-store";

type Held = { key: string; count: number; message: string };

function nextLine(
  held: Held,
  list: ChangeList,
  key: string,
  words: ChangesWords,
): string | null {
  if (held.key !== key) return pluralTemplate(words.announce.count, list.total);
  const added = list.rows.length - held.count;
  return added > 0 ? pluralTemplate(words.announce.more, added) : null;
}

export function useChangesAnnouncement(
  list: ChangeList | null,
  key: string,
  words: ChangesWords,
): string {
  const [held, setHeld] = useState<Held | null>(null);
  if (!list) return held?.message ?? "";
  const count = list.rows.length;
  if (!held) {
    setHeld({ key, count, message: "" });
    return "";
  }
  const line = nextLine(held, list, key, words);
  if (line !== null) {
    setHeld({ key, count, message: line });
    return line;
  }
  if (count !== held.count) setHeld({ ...held, count });
  return held.message;
}
// D9's one polite line (D9 §7): "{count} changes" after a verdict chip, "{count} more changes loaded"; nothing on the first load.
