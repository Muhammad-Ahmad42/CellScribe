"use client";

import { useMe } from "@/lib/session";
import type { WriteOutcome } from "@/lib/store";
import { useToast } from "@/lib/toasts";

import {
  batchOf,
  type BulkIntent,
  doneText,
  doneTriage,
  failedText,
  partlyText,
} from "../lib/bulk-plan";
import { changeBack } from "../lib/triage-reason";
import type {
  IssueTriage,
  IssueTriageResults,
  WorklistRow,
} from "../lib/worklist-page-types";
import type { WorklistPageWords } from "../lib/worklist-page-words";
import { useTriageHeldStore, useTriageWrites } from "./use-triage";
import type { WorklistSelection } from "./use-worklist-selection";

type Before = ReadonlyMap<string, IssueTriage>;
type Answer = {
  outcome: WriteOutcome<IssueTriageResults | null>;
  results: IssueTriageResults | null;
};

function useUndo(workspaceId: string, words: WorklistPageWords) {
  const writes = useTriageWrites(workspaceId);
  const { show } = useToast();
  return async (results: IssueTriageResults, before: Before) => {
    const pairs = doneTriage(results).flatMap((now) => {
      const was = before.get(now.issue_id);
      return was ? [writes.one(now, changeBack(was))] : [];
    });
    const ok = (await Promise.all(pairs)).every((pair) => pair.outcome.ok);
    const { menu } = words.own;
    show(
      ok
        ? { tone: "status", message: menu.undone }
        : { tone: "alert", message: menu.undoFailed },
    );
  };
}

function useProblem(selection: WorklistSelection, words: WorklistPageWords) {
  const { show } = useToast();
  return (intent: BulkIntent, answer: Answer, again: () => void) => {
    const { outcome, results } = answer;
    const action = { label: words.states.retry, onAct: again };
    if (!outcome.ok) {
      const { error } = outcome;
      const message = failedText(intent, error, words);
      const retryAfter = error.retryAfter ?? undefined;
      show({ tone: "alert", message, retryAfter, action });
      return true;
    }
    if (!results || results.failed === 0) return !results;
    const failed = results.results.filter((r) => r.outcome === "failed");
    selection.keep(failed.map((r) => r.issue_id));
    show({
      tone: "alert",
      message: partlyText(intent, results, words),
      action,
    });
    return true;
  };
}

function useReport(
  workspaceId: string,
  selection: WorklistSelection,
  words: WorklistPageWords,
) {
  const me = useMe()?.user.id ?? null;
  const undo = useUndo(workspaceId, words);
  const problem = useProblem(selection, words);
  const { show } = useToast();
  return (
    intent: BulkIntent,
    answer: Answer,
    before: Before,
    again: () => void,
  ) => {
    const { results } = answer;
    if (problem(intent, answer, again) || !results) return;
    const message = doneText(intent, selection.count, me, words);
    selection.clear();
    show({
      tone: "status",
      message,
      action: {
        label: words.own.menu.undo,
        onAct: () => void undo(results, before),
      },
    });
  };
}

export function useWorklistBulk(
  workspaceId: string,
  selection: WorklistSelection,
  words: WorklistPageWords,
) {
  const held = useTriageHeldStore();
  const writes = useTriageWrites(workspaceId);
  const report = useReport(workspaceId, selection, words);
  const triageOf = (row: WorklistRow) =>
    row.kind === "issue"
      ? (held.getState().issues[row.id] ?? row.triage)
      : null;
  const run = async (intent: BulkIntent): Promise<void> => {
    const rows = selection.rows;
    const before = new Map(
      rows.flatMap((row) => {
        const triage = triageOf(row);
        return triage ? [[row.id, triage] as const] : [];
      }),
    );
    const answer = await writes.bulk(
      batchOf(rows, (row) => triageOf(row) ?? {}, intent),
    );
    report(intent, answer, before, () => void run(intent));
  };
  return (intent: BulkIntent) => void run(intent);
}
// D2's bulk actions (D2 §7): one triage for the selection, its toast with Undo, a partial failure keeping the failed rows selected.
