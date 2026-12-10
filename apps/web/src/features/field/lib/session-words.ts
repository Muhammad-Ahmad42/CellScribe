import * as z from "@/lib/zod";

const text = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, text]));
  return z.object(shape as Record<K, typeof text>);
}

const plural = group(["one", "other"]);
const testKeys = ["download", "upload", "latency", "web"] as const;

const wordsSchema = z.object({
  ...group(["page", "documentTitle", "loading", "error", "crumbs"]).shape,
  ...group(["fieldVisits", "crumbSession", "title", "dash", "help"]).shape,
  ...group(["metaClosed", "metaOpen", "whereRoute"]).shape,
  wherePoints: plural,
  upload: group(["complete", "receiving"]),
  actions: group([
    "openChange",
    "download",
    "openSession",
    "noChange",
    "noSession",
  ]),
  arriving: z.object({
    ...group(["lead", "body", "bodyNone", "finished"]).shape,
    samples: plural,
    results: plural,
  }),
  nsa: group(["lead", "body"]),
  map: z.object({
    ...group(["title", "route", "view", "mapTab", "tableTab"]).shape,
    ...group(["showingTable", "showingMap", "attribution"]).shape,
    ...group(["attributionHref", "routeFailed", "retry", "nothingTitle"]).shape,
    ...group(["nothingLine", "noPlace"]).shape,
    points: plural,
    samples: plural,
    labels: z.object({
      mapPoints: plural,
      ...group(["mapRoute", "zoomIn", "zoomOut", "panNorth", "panSouth"]).shape,
      ...group(["panWest", "panEast", "fit", "start", "end", "gesture"]).shape,
      ...group(["tilesFailed", "noWebgl", "unavailable", "retry"]).shape,
    }),
  }),
  places: z.object({
    ...group(["caption", "captionRoute", "point", "accuracy", "serving"]).shape,
    ...group(["showing", "more", "moreFailed", "retry", "moreLoaded"]).shape,
    loadFailed: text,
    columns: group([
      "point",
      "time",
      "place",
      "accuracy",
      "serving",
      "rsrp",
      "rsrq",
      "sinr",
    ]),
  }),
  results: z.object({
    ...group(["title", "mist", "caption", "captionRoute"]).shape,
    ...group(["cardTitle", "cardServing", "empty"]).shape,
    columns: group([
      "point",
      ...testKeys,
      "jitter",
      "test",
      "time",
      "place",
      "result",
    ]),
    tests: group(testKeys),
  }),
  reasons: group(["notReported", "didNotFinish", "noFix", "notUploaded"]),
  validation: z.object({
    ...group(["title", "changeLine", "noSession", "sessionLine"]).shape,
    ...group(["judgedLine", "mistWaiting", "checking", "caption"]).shape,
    ...group(["failedLead", "failedBody"]).shape,
    ...group(["notEnoughTitle", "notEnoughBody"]).shape,
    pills: group([
      "waiting_for_window",
      "checking",
      "pass",
      "fail",
      "not_enough_data",
    ]),
    labels: group(["change", "this", "before", "after", "judged"]),
    columns: group(["point", "test", "before", "after", "change"]),
  }),
  facts: group([
    "title",
    "visit",
    "recordedBy",
    "phone",
    "appVersion",
    "plan",
    "recorded",
    "uploaded",
    "visitValue",
    "phoneValue",
    "recordedValue",
    "recordedOpen",
    "uploadedValue",
  ]),
  live: group(["point", "pointBare"]),
  toasts: group([
    "downloaded",
    "downloadedPartial",
    "failed",
    "retry",
    "rateLimited",
  ]),
});

export type SessionWords = z.infer<typeof wordsSchema>;

export function sessionWords(raw: unknown): SessionWords {
  return z.object({ session: wordsSchema }).parse(raw).session;
}
// The words of K14 (K14 §8) from the field.session messages, checked by Zod.
