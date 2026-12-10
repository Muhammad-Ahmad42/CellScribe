import { setupStepKeyValues } from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import { word } from "./setup-words";

function group<K extends string>(keys: readonly K[]) {
  return z.object(
    Object.fromEntries(keys.map((key) => [key, word])) as Record<
      K,
      typeof word
    >,
  );
}

const forms = group(["one", "other"]);

const checklistSchema = z.object({
  ...group([
    "title",
    "loading",
    "finish",
    "finishHeld",
    "readyLead",
    "ready",
    "errorTitle",
    "partialLead",
    "partial",
    "conflict",
    "list",
    "required",
    "optional",
    "state",
    "dash",
    "doneAt",
    "waitingFor",
    "skippedBy",
    "unknown",
    "start",
    "resume",
    "open",
    "skip",
    "undoSkip",
    "waitingHeld",
    "rolePlural",
    "stepHeld",
  ]).shape,
  progress: forms,
  states: group(["done", "to_do", "waiting", "skipped"]),
  steps: z.record(z.enum(setupStepKeyValues), group(["title", "line"])),
});

const toastsSchema = group([
  "skipped",
  "undo",
  "restored",
  "skipFailed",
  "undoFailed",
  "retry",
  "rateLimited",
  "copied",
  "copyFailed",
]);

const mailboxSchema = group([
  "title",
  "line",
  "copy",
  "timeZone",
  "zone",
  "zoneLine",
  "allowlistLead",
  "allowlist",
  "openSettings",
  "errorTitle",
  "needsRoles",
]);

const completeSchema = z.object({
  ...group([
    "title",
    "crumbs",
    "meta",
    "loading",
    "home",
    "back",
    "errorTitle",
    "missing",
    "dash",
    "mailbox",
    "connected",
    "disconnected",
    "lastEmail",
    "noEmail",
    "disconnectedAt",
    "disconnectedTime",
    "openSources",
    "schedule",
    "scheduleLine",
    "daily",
    "weekly",
    "monthly",
    "xlsx",
    "pdf",
    "formatPair",
    "more",
    "noSchedule",
    "openSchedules",
    "firstReport",
    "firstReportAt",
    "firstReportLine",
    "zoneHidden",
    "needsRoles",
    "notFinishedTitle",
    "notFinished",
    "openChecklist",
  ]).shape,
  optionalLead: forms,
  optional: forms,
});

const wordsSchema = z.object({
  checklist: checklistSchema,
  toasts: toastsSchema,
  mailbox: mailboxSchema,
  complete: completeSchema,
});

export type SetupChecklistWords = z.infer<typeof wordsSchema>;
export type ChecklistWords = SetupChecklistWords["checklist"];
export type SetupToastWords = SetupChecklistWords["toasts"];
export type MailboxWords = SetupChecklistWords["mailbox"];
export type CompleteWords = SetupChecklistWords["complete"];

export const setupChecklistWords = (raw: unknown): SetupChecklistWords =>
  wordsSchema.parse(raw);
// B5's and B7's words (B5 §8, B7 §8), read once on the server from the setup-checklist namespace and checked by Zod.
