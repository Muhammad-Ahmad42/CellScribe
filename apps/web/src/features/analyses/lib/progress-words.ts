import { runStepKeyValues, stepFailureCodeValues } from "@cellscribe/contracts";

import * as z from "@/lib/zod";

const text = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, text]));
  return z.object(shape as Record<K, typeof text>);
}

const plural = group(["one", "other"]);

const progressSchema = z.object({
  ...group([
    "title",
    "document",
    "meta",
    "crumbs",
    "error",
    "cancel",
    "stoppingReason",
    "results",
    "stepsTitle",
    "stepsLabel",
  ]).shape,
  steps: group(runStepKeyValues),
  stepState: group([
    "waiting",
    "running",
    "done",
    "doneNoTime",
    "failed",
    "notRun",
    "loaded",
  ]),
  duration: group(["seconds", "minutes", "hours"]),
  figures: group(["health", "numbers", "openHealth"]),
  warnings: z.object({
    ...group(["notEnough", "baseline_days", "template_notes"]).shape,
    figures_held_back: plural,
  }),
  failure: z.object({
    ...group(["retry", "openHealth", "openMapping", "file_unreadable_plain"])
      .shape,
    ...group(stepFailureCodeValues).shape,
  }),
  access: group(["health", "mapping", "start"]),
  pills: group([
    "running",
    "stopping",
    "done",
    "failed",
    "cancelled",
    "replaced",
  ]),
  banners: group([
    "doneLead",
    "doneNone",
    "doneOne",
    "doneMany",
    "failedLead",
    "failedRetry",
    "failedFile",
    "stopping",
    "cancelledLead",
    "cancelledBody",
    "startNew",
    "replacedLead",
    "replacedBody",
    "openLater",
    "partialLead",
    "partialBody",
  ]),
  paused: group(["line", "refresh"]),
  side: z.object({
    ...group([
      "title",
      "kind",
      "started",
      "startedValue",
      "day",
      "cells",
      "cellsAll",
      "cellsAllLeft",
      "kpis",
      "kpisAll",
      "finished",
      "files",
      "fileHealth",
      "hint",
    ]).shape,
    kinds: group(["daily", "ad_hoc", "verification"]),
    cellsCount: plural,
    kpisSome: plural,
  }),
  dialog: group(["title", "body", "keep", "confirm", "openFailed"]),
  toasts: group(["cancelFailed", "retryFailed", "retry"]),
  live: group(["stepDone", "finished", "retrying"]),
});

const wordsSchema = z.object({
  progress: progressSchema,
  runs: z.object({
    triggers: group(["schedule", "email", "manual"]),
    files: plural,
  }),
  run: group([
    "crumb",
    "crumbAdHoc",
    "crumbVerification",
    "zoneHidden",
    "zoneTip",
  ]),
});

export type ProgressWords = z.infer<typeof progressSchema> & {
  triggers: z.infer<typeof wordsSchema>["runs"]["triggers"];
  files: z.infer<typeof wordsSchema>["runs"]["files"];
  labels: z.infer<typeof wordsSchema>["run"];
};

export function progressWords(raw: unknown): ProgressWords {
  const { progress, runs, run } = wordsSchema.parse(raw);
  const { triggers, files } = runs;
  return { ...progress, triggers, files, labels: run };
}
// The words of E5 (E5 §8) from the analyses namespace, checked by Zod, with the trigger names and run label forms E1 shares.
