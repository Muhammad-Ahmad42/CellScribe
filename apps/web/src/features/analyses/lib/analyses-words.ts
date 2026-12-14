import * as z from "@/lib/zod";

const text = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, text]));
  return z.object(shape as Record<K, typeof text>);
}

const plural = group(["one", "other"]);

const analysesSchema = z.object({
  line: group(["arrived", "notToday"]),
  openReport: group(["label", "notArrived", "noRun", "failed"]),
  load: z.object({
    ...group([
      "today",
      "latest",
      "analysed",
      "analysing",
      "analysisFailed",
      "cancelled",
      "checking",
      "loadFailed",
      "health",
      "noHealth",
      "dash",
      "ring",
      "facts",
      "critical",
      "major",
      "separator",
      "checkingLine",
      "noRun",
      "running",
      "failed",
      "notLoaded",
      "openResults",
      "openResultsName",
      "openProgress",
      "openProgressName",
      "dataHealth",
      "dataHealthName",
      "error",
    ]).shape,
    files: plural,
    cells: plural,
    issues: plural,
  }),
  banners: group([
    "partialLead",
    "partial",
    "openDataHealth",
    "staleLead",
    "stale",
    "checkSources",
    "runningLead",
    "running",
    "seeProgress",
    "failedLead",
    "seeFailure",
    "supersededLead",
    "superseded",
    "openNewer",
  ]),
  empty: group([
    "title",
    "setup",
    "setupAction",
    "upload",
    "uploadAction",
    "wait",
  ]),
  kpis: group([
    "heading",
    "target",
    "normal",
    "dash",
    "missing",
    "critical",
    "error",
  ]),
  health: z.object({
    ...group([
      "title",
      "openMap",
      "line",
      "normal",
      "far",
      "critical",
      "label",
      "range",
      "criticalDays",
      "groupDays",
      "and",
      "caption",
      "group",
      "criticalCell",
      "noData",
      "error",
    ]).shape,
    levels: group(["none", "low", "mid", "far"]),
  }),
  run: group([
    "crumb",
    "crumbAdHoc",
    "crumbVerification",
    "title",
    "document",
    "finished",
    "finishedEarlier",
    "notFinished",
    "meta",
    "metaNoHealth",
    "error",
    "zoneHidden",
    "zoneTip",
    "crumbs",
  ]),
  stats: z.object({
    ...group([
      "label",
      "issues",
      "minor",
      "noIssues",
      "episodes",
      "noEpisodes",
      "notes",
      "forYou",
      "forOthers",
      "approved",
      "noNotes",
      "figures",
      "of",
      "allMatch",
      "noFigures",
      "notesUnavailable",
      "figuresUnavailable",
    ]).shape,
    folded: plural,
    held: plural,
  }),
});

export type AnalysesWords = z.infer<typeof analysesSchema>;

export function analysesWords(raw: unknown): AnalysesWords {
  return analysesSchema.parse(raw);
}
// The analyses words of D1 and E6 (D1 §8, E6 §8), read once on the server from the analyses namespace and checked by Zod.
