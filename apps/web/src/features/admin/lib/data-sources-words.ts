import {
  sourceLastFileStateValues,
  sourceStateValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

const text = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, text]));
  return z.object(shape as Record<K, typeof text>);
}

const wordsSchema = z.object({
  ...group(["title", "line", "backToSetup", "sourcesLabel", "state", "retry"])
    .shape,
  ...group(["error", "loading", "rateLimited", "linkWithheld"]).shape,
  mailbox: group([
    "label",
    "line",
    "address",
    "lastEmail",
    "copy",
    "copied",
    "copyFailed",
    "allowlistLead",
    "allowlist",
    "openAllowlist",
    "connectLead",
    "connect",
    "pausedLead",
    "paused",
    "pause",
    "resume",
    "pausedToast",
    "resumedToast",
    "announcePaused",
    "undo",
    "pauseFailed",
    "resumeFailed",
    "openServiceHealth",
    "noTestFile",
  ]),
  uploads: group(["label", "title", "line", "uploadFiles", "noTestFile"]),
  rows: group([
    "lastFile",
    "lastTest",
    "usualArrival",
    "noFile",
    "notSet",
    "notTested",
    "fileLine",
    "fileLineNoScore",
    "uploadedLine",
    "openDataHealth",
    "openMapping",
    "dash",
  ]),
  fileStates: group(sourceLastFileStateValues),
  test: group([
    "action",
    "passed",
    "problemsColumns",
    "problemsRows",
    "failed",
    "running",
    "passedToast",
    "startFailed",
    "announceStart",
    "announcePassed",
    "announceProblems",
  ]),
  steps: group(["checking_file", "checking_columns", "reading_rows"]),
  arrival: group([
    "change",
    "save",
    "cancel",
    "label",
    "invalid",
    "saved",
    "failed",
  ]),
  pills: group(sourceStateValues),
  pillLines: group([...sourceStateValues, "waitingUploads"]),
  banners: group([
    "staleLead",
    "stale",
    "partialLead",
    "partial",
    "partialCard",
    "conflictLead",
    "conflict",
  ]),
  sites: group([
    "title",
    "line",
    "lastImport",
    "inCellScribe",
    "columnsRead",
    "columns",
    "noneYet",
    "noSites",
    "importLine",
    "totals",
    "prompt",
    "choose",
    "inputLabel",
    "rule",
    "onlyAdmins",
    "error",
    "v1",
    "openSites",
    "imported",
    "announceImported",
    "stopped",
    "stop",
    "progress",
    "size",
  ]),
  siteRow: group([
    "uploading",
    "checking",
    "wrong_type",
    "wrongTypeLine",
    "too_large",
    "tooLargeLine",
    "dropped",
    "server",
    "stopped",
    "done",
    "doneLine",
  ]),
  rejects: group([
    "title",
    "hint",
    "caption",
    "row",
    "column",
    "reason",
    "card",
    "showing",
    "more",
    "moreFailed",
  ]),
});

export type DataSourcesWords = z.infer<typeof wordsSchema>;

const messagesSchema = z.object({
  settings: z.object({ "data-sources": wordsSchema }),
});

export function dataSourcesWords(messages: unknown): DataSourcesWords {
  return messagesSchema.parse(messages).settings["data-sources"];
}
// J7's words (J7 §7, §8) from the settings.data-sources namespace, read on the server and checked by Zod.
