import { fileStepValues } from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import { group, plural, text } from "./word-schemas";

const filesSchema = z.object({
  ...group(["title", "hint", "caption", "rejected", "health"]).shape,
  ...group(["receivedOn", "card", "cardVia"]).shape,
  columns: group([
    "file",
    "received",
    "rows",
    "slashZero",
    "nil",
    "health",
    "state",
    "actions",
  ]),
  via: group(["upload", "mailbox"]),
  pills: group([
    "loaded",
    "late",
    "failed",
    "duplicate",
    "replaced",
    "notReceived",
  ]),
  lines: group(["late", "duplicate", "replaced", "notReceived"]),
});

const cellsSchema = z.object({
  ...group(["title", "hint", "find", "caption", "daysOf", "include"]).shape,
  ...group(["card", "includeAll", "more", "moreFailed", "retry", "error"])
    .shape,
  ...group(["emptyTitle", "emptyLine", "noMatchTitle", "noMatchLine"]).shape,
  ...group(["clear", "heardOut", "heardIn", "heardAll"]).shape,
  columns: group([
    "cell",
    "days",
    "missing",
    "outage",
    "slashZero",
    "nil",
    "include",
  ]),
  leftOut: plural,
});

const dataHealthSchema = z.object({
  ...group(["title", "document", "crumb", "backSetup", "error", "meta"]).shape,
  ...group(["metaScore", "metaNoScore", "notScored"]).shape,
  metaFiles: plural,
  primary: group([
    "continue",
    "progress",
    "results",
    "startNew",
    "checking",
    "failed",
  ]),
  pills: group(["below", "checking", "failed", "superseded"]),
  banners: group([
    "partialLead",
    "partialBody",
    "belowLead",
    "belowBody",
    "checkingLead",
    "checkingBody",
    "failedLead",
    "failedBody",
    "failedPlain",
    "openMapping",
    "supersededLead",
    "supersededBody",
    "openCurrent",
    "startFailed",
    "rateLimited",
  ]),
  summary: group([
    "title",
    "ring",
    "slashZero",
    "slashZeroValue",
    "nil",
    "nilValue",
    "outages",
    "outagesValue",
    "missingCellDays",
    "lateFiles",
    "duplicates",
    "dashFallback",
    "dash",
  ]),
  files: filesSchema,
  replace: group([
    "action",
    "name",
    "input",
    "title",
    "body",
    "keep",
    "confirm",
    "openFailed",
    "started",
    "done",
    "heard",
    "failed",
    "wrongType",
    "tooLarge",
  ]),
  rejects: z.object({
    ...group(["title", "hint", "caption", "showing", "more"]).shape,
    ...group(["moreFailed", "retry", "card"]).shape,
    columns: group(["row", "column", "reason"]),
  }),
  cells: cellsSchema,
  live: group(["ready"]),
  zone: group(["hidden", "tip"]),
});

const wordsSchema = z.object({
  dataHealth: dataHealthSchema,
  uploads: z.object({
    rows: z.object({
      steps: z.object(
        Object.fromEntries(fileStepValues.map((key) => [key, text])) as Record<
          (typeof fileStepValues)[number],
          typeof text
        >,
      ),
    }),
  }),
});

export type LoadHealthWords = z.infer<typeof dataHealthSchema> & {
  steps: z.infer<typeof wordsSchema>["uploads"]["rows"]["steps"];
};

export function loadHealthWords(raw: unknown): LoadHealthWords {
  const { dataHealth, uploads } = wordsSchema.parse(raw);
  return { ...dataHealth, steps: uploads.rows.steps };
}
// The words of E4 (E4 §8) from the analyses namespace, checked by Zod, with E3's file step names for a file still being checked.
