import type { AppError } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";

import type { SchedulesWords } from "./schedules-words";

export type ItemKind = "schedule" | "rule";

export type SaveBanner = {
  tone: "critical" | "warning";
  lead: string | null;
  message: string;
};

export type SaveFailure =
  | { kind: "banner"; banner: SaveBanner }
  | { kind: "fields"; issues: { field: string; message: string }[] }
  | { kind: "toast"; message: string; forbidden: boolean }
  | { kind: "gone"; message: string };

const FIELDS: Record<string, string> = {
  "/recipient_list_id": "listId",
  "/threshold": "threshold",
  "/group_id": "groupId",
  "/slot": "slot",
  "/name": "name",
};

function fieldIssues(error: AppError, kind: ItemKind, words: SchedulesWords) {
  return Object.keys(error.fields).flatMap((pointer) => {
    const field = FIELDS[pointer];
    if (!field) return [];
    const message =
      field === "listId"
        ? words.shared.problems.listNotUsable
        : field === "threshold"
          ? words.problems.limitDecimals
          : kind === "rule"
            ? words.problems.groupMissing
            : words.problems.nameLength;
    return [{ field, message }];
  });
}

function conflictOf(
  error: AppError,
  kind: ItemKind,
  words: SchedulesWords,
): SaveFailure | null {
  const { problems } = words;
  if (error.status === 404) {
    const text = kind === "rule" ? words.rules : words.schedules;
    return { kind: "gone", message: text.notFound };
  }
  if (error.status === 412) {
    const lead =
      kind === "rule" ? problems.changedRule : problems.changedSchedule;
    const message = problems.changedLine;
    return { kind: "banner", banner: { tone: "warning", lead, message } };
  }
  if (error.status !== 409) return null;
  const message = problems.ruleExists;
  return { kind: "banner", banner: { tone: "critical", lead: null, message } };
}

export function saveFailureOf(
  error: AppError,
  kind: ItemKind,
  words: SchedulesWords,
): SaveFailure {
  const { problems } = words;
  const conflict = conflictOf(error, kind, words);
  if (conflict) return conflict;
  const issues = fieldIssues(error, kind, words);
  if (issues.length) return { kind: "fields", issues };
  if (error.kind === "permission") {
    return { kind: "toast", message: words.forbidden, forbidden: true };
  }
  if (error.kind === "rate_limited") {
    const seconds = error.retryAfter ?? 30;
    const message = fillTemplate(words.rateLimited, { seconds });
    return { kind: "toast", message, forbidden: false };
  }
  const message =
    error.cause === "timeout"
      ? problems.timeout
      : kind === "rule"
        ? problems.saveRule
        : problems.saveSchedule;
  return { kind: "banner", banner: { tone: "critical", lead: null, message } };
}
// A refused save, placed (J12 §8): 404 closes with its toast, 412 and 409 a banner, 422 on its fields, 403 and 429 a toast, else a banner.
