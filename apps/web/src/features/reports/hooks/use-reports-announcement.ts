"use client";

import { useState } from "react";

import { fillTemplate, pluralTemplate } from "@/lib/format";

import type { ReportListWords } from "../lib/report-list-words";
import type { Report } from "../schemas/report-schema";

type Held = {
  key: string;
  status: ReadonlyMap<string, Report["status"]>;
  message: string;
};

const statusOf = (items: readonly Report[]) =>
  new Map(items.map(({ id, status }) => [id, status] as const));

function changeLine(
  items: readonly Report[],
  before: Held["status"],
  words: ReportListWords,
): string | null {
  for (const item of items) {
    const was = before.get(item.id);
    if (!was || was === item.status) continue;
    const { title } = item;
    if (item.status === "sent") {
      return fillTemplate(words.announce.sent, { title });
    }
    if (item.status === "failed") {
      return fillTemplate(words.announce.failed, { title });
    }
    if (was === "generating") {
      return fillTemplate(words.announce.ready, { title });
    }
  }
  return null;
}

export function useReportsAnnouncement(
  items: readonly Report[] | null,
  key: string,
  words: ReportListWords,
): string {
  const [held, setHeld] = useState<Held | null>(null);
  if (!items) return held?.message ?? "";
  const status = statusOf(items);
  if (!held) {
    setHeld({ key, status, message: "" });
    return "";
  }
  if (held.key !== key) {
    const message = pluralTemplate(words.foot.showing, items.length);
    setHeld({ key, status, message });
    return message;
  }
  const line = changeLine(items, held.status, words);
  if (line === null) {
    if (status.size !== held.status.size) setHeld({ ...held, status });
    return held.message;
  }
  setHeld({ key, status, message: line });
  return line;
}
// G1's one polite line (G1 §12): the count after a filter change, a row's ready, sent or failed once, and nothing on the first load.
