import type { AppError } from "@/lib/errors";

import { fillWords } from "./format-figures";
import type {
  DismissReason,
  IssueTriage,
  IssueTriageBatch,
  IssueTriageResults,
  IssueTriageUpdate,
  PersonRef,
  TriageAction,
  WorklistRow,
} from "./worklist-page-types";
import type { WorklistPageWords } from "./worklist-page-words";
import { pluralOf } from "./worklist-row-text";

export type BulkKind = "assign" | "unassign" | "watch" | "unwatch" | "dismiss";

export type BulkIntent = {
  kind: BulkKind;
  person?: PersonRef | null;
  reason?: DismissReason;
};

export function changeOf(intent: BulkIntent): IssueTriageUpdate {
  if (intent.kind === "assign") {
    return {
      state: "assigned",
      assignee_id: intent.person?.id ?? null,
      dismiss_reason: null,
    };
  }
  if (intent.kind === "watch")
    return { state: "watching", assignee_id: null, dismiss_reason: null };
  if (intent.kind === "dismiss") {
    return {
      state: "dismissed",
      assignee_id: null,
      dismiss_reason: intent.reason ?? "known_outage",
    };
  }
  return { state: "new", assignee_id: null, dismiss_reason: null };
}

export function batchOf(
  rows: readonly WorklistRow[],
  triageOf: (row: WorklistRow) => { version?: number },
  intent: BulkIntent,
): IssueTriageBatch {
  const issues = rows.filter((row) => row.kind === "issue");
  return {
    items: issues.map((row) => ({
      issue_id: row.id,
      version: triageOf(row).version ?? 1,
    })),
    episode_ids: rows
      .filter((row) => row.kind === "episode")
      .map((row) => row.id),
    change: changeOf(intent),
  };
}

export const actionOf = (kind: BulkKind): TriageAction =>
  kind === "unassign" ? "assign" : kind;

export function doneText(
  intent: BulkIntent,
  count: number,
  me: string | null,
  words: WorklistPageWords,
): string {
  const { toast, menu } = words.own;
  if (intent.kind === "assign") {
    const person = intent.person;
    const name = person?.id === me ? menu.you : (person?.name ?? "");
    return pluralOf(toast.assigned, count, { name });
  }
  if (intent.kind === "dismiss") {
    const reason = menu.reasons[intent.reason ?? "known_outage"];
    return pluralOf(toast.dismissed, count, { reason });
  }
  const forms = {
    unassign: toast.unassigned,
    watch: toast.watched,
    unwatch: toast.unwatched,
  };
  return pluralOf(forms[intent.kind], count);
}

export function partlyText(
  intent: BulkIntent,
  results: IssueTriageResults,
  words: WorklistPageWords,
) {
  const { toast } = words.own;
  const total = results.done + results.failed;
  const head = fillWords(toast.partly[intent.kind], {
    done: results.done,
    total,
  });
  return `${head} ${pluralOf(toast.failedIssues, results.failed)}`;
}

export function failedText(
  intent: BulkIntent,
  error: AppError,
  words: WorklistPageWords,
) {
  const { cause } = words.states;
  const line = error.retryAfter
    ? fillWords(cause.rateLimited, { seconds: error.retryAfter })
    : error.cause === "timeout"
      ? cause.timeout
      : cause.server;
  return `${words.own.toast.failed[intent.kind]}. ${line}`;
}

export const doneTriage = (results: IssueTriageResults): IssueTriage[] =>
  results.results.flatMap((item) => (item.triage ? [item.triage] : []));
// D2's bulk triage (D2 §7): the change and batch for an intent, and the toasts' words for done, partly done and failed.
