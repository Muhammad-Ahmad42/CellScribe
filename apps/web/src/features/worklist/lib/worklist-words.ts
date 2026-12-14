import * as z from "@/lib/zod";

export function wordsOf<const K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, z.string()]));
  return z.object(shape as Record<K, z.ZodMiniString>);
}

const sharedSchema = z.object({
  severity: wordsOf(["critical", "major", "minor"]),
  impact: wordsOf(["failed", "users", "drops"]),
  note: wordsOf([
    "waitingForYou",
    "approved",
    "figureHeld",
    "rejected",
    "expired",
    "noNote",
    "minor",
    "unavailable",
  ]),
  ...wordsOf([
    "confidence",
    "percent",
    "causeName",
    "notEnoughData",
    "noValue",
    "dash",
    "vs",
    "nothingLost",
    "noAccess",
  ]).shape,
});

export const statesSchema = z.object({
  cause: wordsOf(["timeout", "network", "server", "rateLimited"]),
  reference: z.string(),
  retry: z.string(),
});

export const topIssuesSchema = wordsOf([
  "title",
  "openWorklist",
  "openResults",
  "tableLabel",
  "cell",
  "kpi",
  "nowVsNormal",
  "trend",
  "cause",
  "severity",
  "emptyTitle",
  "emptyLine",
  "noRunTitle",
  "noRunLine",
  "titleNoRun",
  "openReport",
  "error",
]);

export const episodesSchema = wordsOf([
  "heading",
  "when",
  "where",
  "kpis",
  "stillOpen",
  "range",
  "sameDay",
  "whereLine",
  "sharedCause",
  "openEpisode",
  "sparkLabel",
  "sparkCaption",
  "day",
  "value",
  "error",
]);

export const runIssuesSchema = wordsOf([
  "heading",
  "line",
  "severityLabel",
  "all",
  "critical",
  "major",
  "minor",
  "segmentName",
  "allName",
  "rank",
  "rankName",
  "cell",
  "kpi",
  "nowVsNormal",
  "impact",
  "cause",
  "causeFeedback",
  "severity",
  "note",
  "episode",
  "onItsOwn",
  "showing",
  "showAll",
  "showTop",
  "filtered",
  "allShown",
  "groupChip",
  "removeGroup",
  "emptyTitle",
  "emptyLine",
  "emptySeverity",
  "emptyGroup",
  "emptyFilterLine",
  "showAllIssues",
  "moreFailed",
  "error",
  "cardLine",
]);

export const runNotesSchema = wordsOf([
  "heading",
  "line",
  "note",
  "check",
  "approverColumn",
  "waiting",
  "action",
  "you",
  "review",
  "open",
  "match",
  "hours",
  "minutes",
  "days",
  "cardLine",
  "kpiAfter",
  "emptyTitle",
  "emptyNone",
  "emptyReviewed",
  "error",
]);

export type SharedWords = z.infer<typeof sharedSchema>;
export type StatesWords = z.infer<typeof statesSchema>;

export type PartWords<T> = { own: T; shared: SharedWords; states: StatesWords };

export type TopIssuesWords = PartWords<z.infer<typeof topIssuesSchema>>;
export type EpisodesWords = PartWords<z.infer<typeof episodesSchema>>;
export type RunIssuesWords = PartWords<z.infer<typeof runIssuesSchema>>;
export type RunNotesWords = PartWords<z.infer<typeof runNotesSchema>>;

export { sharedSchema };
// The worklist's words (D1, E6, D4) checked by Zod: the shared words, each card's own and the states' cause lines.
