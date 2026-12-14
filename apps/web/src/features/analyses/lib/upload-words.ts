import { fileStepValues } from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import { group, plural, text } from "./word-schemas";

const rowsSchema = z.object({
  ...group([
    "size",
    "ready",
    "waiting",
    "uploading",
    "progress",
    "replaces",
    "remove",
    "stop",
    "retry",
    "retryName",
    "checkHealth",
    "checkHealthName",
    "mapping",
    "mappingName",
  ]).shape,
  steps: group(fileStepValues),
  pills: group([
    "wrongType",
    "tooLarge",
    "loaded",
    "duplicate",
    "failed",
    "notLoaded",
  ]),
  lines: group([
    "wrongType",
    "tooLarge",
    "loaded",
    "range",
    "duplicate",
    "formatNotRecognised",
    "rowsRejected",
    "infected",
    "attemptsExhausted",
    "dropped",
    "server",
  ]),
});

const panelSchema = z.object({
  ...group([
    "title",
    "show",
    "hide",
    "close",
    "list",
    "uploading",
    "loaded",
    "failed",
    "refused",
    "separator",
    "limits",
    "clear",
    "open",
    "openFailed",
    "showUploads",
    "failedToast",
    "rateLimited",
  ]).shape,
  announce: group([
    "started",
    "uploaded",
    "loaded",
    "refused",
    "failed",
    "stopped",
    "closed",
    "allDone",
  ]),
});

const pageSchema = z.object({
  ...group(["title", "line", "backSetup", "backStart", "list", "tooMany"])
    .shape,
  drop: group(["prompt", "choose", "note", "input", "counter", "plusOne"]),
  footer: z.object({
    ...group(["clear", "uploadNone", "chooseFirst", "uploading"]).shape,
    count: plural,
    upload: plural,
  }),
  status: z.object({
    ready: plural,
    removed: text,
  }),
  side: group([
    "title",
    "formats",
    "formatsValue",
    "size",
    "sizeValue",
    "count",
    "countValue",
    "duplicates",
    "duplicatesValue",
    "after",
    "mapping",
  ]),
});

const treeSchema = z.object({
  uploads: z.object({
    ...pageSchema.shape,
    rows: rowsSchema,
    panel: panelSchema,
  }),
});

export type UploadRowWords = z.infer<typeof rowsSchema>;
export type UploadPanelWords = z.infer<typeof panelSchema>;
export type UploadPageWords = z.infer<typeof pageSchema>;

export interface UploadProgressWords {
  panel: UploadPanelWords;
  rows: UploadRowWords;
}

export type UploadWords = UploadPageWords & {
  rows: UploadRowWords;
  crumbs: string;
  listCrumb: string;
};

export function uploadProgressWords(analyses: unknown): UploadProgressWords {
  const { panel, rows } = treeSchema.parse(analyses).uploads;
  return { panel, rows };
}

export function uploadPageWords(
  analyses: unknown,
): Omit<UploadWords, "crumbs" | "listCrumb"> {
  const { uploads } = treeSchema.parse(analyses);
  return { ...pageSchema.parse(uploads), rows: uploads.rows };
}
// E3's and O11's words (E3 §8, O11 §8), read once on the server from the analyses namespace and checked by Zod.
