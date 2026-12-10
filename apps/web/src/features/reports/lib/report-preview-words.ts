import * as z from "@/lib/zod";

import type { ReportsWords } from "./reports-words";

const text = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, text]));
  return z.object(shape as Record<K, typeof text>);
}

const forms = z.object({ one: text, other: text });

const previewSchema = z.object({
  ...group(["document", "crumbs", "error", "zoneTip", "zoneHidden"]).shape,
  kinds: group(["daily", "weekly", "monthly", "on_demand"]),
  meta: z.object({
    ...group([
      "allCells",
      "built",
      "builtOn",
      "toList",
      "noRecipients",
      "range",
    ]).shape,
    cells: forms,
  }),
  pills: group([
    "sent",
    "notSentYet",
    "ready",
    "waiting",
    "rejected",
    "expired",
    "notSent",
    "buildFailed",
    "generating",
  ]),
  actions: group(["exportPdf", "exportName", "building", "buildFailed"]),
  banners: group([
    "waitingOther",
    "waitingYou",
    "waitingOtherLine",
    "waitingYouLine",
    "recipients",
    "openApprovals",
    "rejected",
    "rejectedNoReason",
    "expired",
    "deliveryLead",
    "deliveryAt",
    "openQueue",
    "changedLead",
    "changed",
    "openAnalysis",
    "generatingLead",
    "generating",
    "buildFailedLead",
    "partialLead",
    "partialFiles",
    "partialDays",
    "openDataHealth",
  ]),
  live: group(["sent", "ready", "buildFailed"]),
  cards: group([
    "label",
    "health",
    "ofHundred",
    "cellsReported",
    "noScore",
    "issues",
    "critical",
    "major",
    "minor",
    "notes",
    "approved",
    "pending",
    "episodes",
    "folded",
    "noneFound",
    "noneWritten",
  ]),
  brand: group(["times"]),
  sheets: group([
    "tabs",
    "frame",
    "region",
    "showing",
    "showingNotes",
    "more",
    "moreFailed",
    "retry",
    "error",
  ]),
  cells: z.object({
    ...group([
      "rank",
      "dash",
      "noValue",
      "vs",
      "notEnoughData",
      "cause",
      "confidence",
      "open",
      "span",
    ]).shape,
    severity: group(["critical", "major", "minor"]),
    note: group([
      "approved",
      "pending_review",
      "none_not_enough_data",
      "none_minor",
    ]),
  }),
  empty: group([
    "kpiTitle",
    "kpiLine",
    "kpiLineBare",
    "episodesTitle",
    "episodesLine",
    "notesTitle",
    "notesLine",
    "healthTitle",
    "healthLine",
  ]),
  note: group([
    "approved",
    "pending",
    "check",
    "dataUsed",
    "notChecked",
    "open",
    "figure",
    "fact",
    "value",
  ]),
});

export type PreviewWords = z.infer<typeof previewSchema>;

export type PreviewPartWords = { reports: ReportsWords; preview: PreviewWords };

export function previewWords(raw: unknown): PreviewWords {
  return previewSchema.parse(raw);
}
// G2's words (G2 §8), read once on the server from the reports namespace's preview group and checked by Zod.
