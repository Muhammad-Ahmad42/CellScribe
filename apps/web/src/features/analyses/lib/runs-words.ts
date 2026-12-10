import * as z from "@/lib/zod";

const text = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, text]));
  return z.object(shape as Record<K, typeof text>);
}

const plural = group(["one", "other"]);

const runsSchema = z.object({
  ...group([
    "title",
    "line",
    "start",
    "heading",
    "hint",
    "caption",
    "stateLabel",
    "triggerLabel",
    "clear",
    "partialFiles",
    "healthValue",
    "dash",
    "dashName",
    "error",
    "ended",
  ]).shape,
  states: group(["all", "running", "done", "failed"]),
  triggers: group(["schedule", "email", "manual"]),
  day: group(["group", "any", "previous", "next", "nextReason", "choose"]),
  columns: group(["run", "started", "files", "health", "issues", "state"]),
  scope: z.object({
    ...group(["allCells", "allKpis", "separator"]).shape,
    cells: plural,
    kpis: plural,
  }),
  time: group(["earlier"]),
  files: plural,
  partialTip: plural,
  severity: group(["critical", "major", "minor"]),
  pills: group([
    "running",
    "stopping",
    "done",
    "failed",
    "cancelled",
    "replaced",
    "replacedTip",
  ]),
  card: z.object({
    ...group(["trigger", "figures", "noHealth"]).shape,
    issues: plural,
  }),
  foot: z.object({
    ...group(["more", "moreFailed", "retry"]).shape,
    showing: plural,
  }),
  empty: group(["title", "line", "action", "filteredTitle", "filteredLine"]),
  stale: group(["lead", "body"]),
});

const wordsSchema = z.object({
  runs: runsSchema,
  run: group(["crumb", "crumbAdHoc", "crumbVerification"]),
});

export type RunsWords = z.infer<typeof runsSchema> & {
  labels: z.infer<typeof wordsSchema>["run"];
};

export function runsWords(raw: unknown): RunsWords {
  const { runs, run } = wordsSchema.parse(raw);
  return { ...runs, labels: run };
}
// The words of E1 (E1 §8) from the analyses namespace, checked by Zod, with the run label's three forms.
