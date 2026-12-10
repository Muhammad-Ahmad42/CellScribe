import * as z from "@/lib/zod";

import { newReportWords } from "./new-report-words";

const text = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, text]));
  return z.object(shape as Record<K, typeof text>);
}

const plural = group(["one", "other"]);

const listSchema = z.object({
  ...group(["title", "line", "schedules", "packs", "create", "createReason"])
    .shape,
  ...group(["heading", "hint", "caption", "region", "stateLabel", "kindLabel"])
    .shape,
  ...group(["clear", "dash", "dashName", "error", "range", "changed"]).shape,
  states: group(["all", "ready", "generating", "failed"]),
  kinds: group(["daily", "weekly", "monthly", "on_demand"]),
  day: group(["group", "any", "previous", "next", "nextReason", "choose"]),
  columns: group(["report", "period", "scope", "health", "state"]),
  sub: group(["to", "none"]),
  scope: z.object({ ...group(["all", "more"]).shape, cells: plural }),
  health: group(["value", "notScoredYet", "notBuilt"]),
  partial: z.object({
    ...group(["files", "days", "daysTip"]).shape,
    filesTip: plural,
  }),
  pills: z.object({
    ...group(["generating", "notSentYet", "ready", "waiting", "sent"]).shape,
    ...group(["sentEarlier", "notSent", "buildFailed", "rejected"]).shape,
    ...group(["expired"]).shape,
  }),
  tips: group(["waiting", "deliveryFailed"]),
  card: group(["health", "healthNone"]),
  foot: z.object({
    ...group(["more", "moreFailed", "retry"]).shape,
    showing: plural,
  }),
  empty: group(["title", "line", "action", "filteredTitle", "filteredLine"]),
  stale: group(["lead", "body"]),
  announce: group(["ready", "sent", "failed"]),
});

export type ReportListWords = z.infer<typeof listSchema>;

export function newReportWordsOf(raw: unknown) {
  return newReportWords(
    z.object({ newReport: z.unknown() }).parse(raw).newReport,
  );
}

export function reportListWords(raw: unknown): ReportListWords {
  return z.object({ list: listSchema }).parse(raw).list;
}
// The words of G1 (G1 §8) from the reports namespace, checked by Zod.
