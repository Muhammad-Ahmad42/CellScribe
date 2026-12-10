"use client";

import { useRouter } from "next/navigation";

import type { AppError } from "@/lib/errors";
import { hrefFor } from "@/lib/navigation";
import { useWorkspace } from "@/lib/session";
import { useToast } from "@/lib/toasts";

import { failureLine } from "../lib/failure-line";
import { fillWords } from "../lib/format-figures";
import type { IssueWords } from "../lib/issue-words";
import type { Issue } from "../lib/worklist-types";

type ApproveToastOptions = {
  workspaceId: string;
  issue: Issue;
  words: IssueWords;
};

export function useApproveToasts(options: ApproveToastOptions) {
  const { workspaceId, issue, words } = options;
  const { show } = useToast();
  const router = useRouter();
  const workspace = useWorkspace(workspaceId)?.name ?? "";
  const run = { workspaceId, runId: issue.run.id };
  const open = () => router.push(hrefFor("analyses.results", run));
  const { own, shared } = words;
  const done = () =>
    show({
      tone: "status",
      message: fillWords(own.approvedToast, { cell: issue.cell.name }),
      action: { label: own.openResults, onAct: open },
    });
  const failed = (error: AppError, retry: () => void) => {
    if (error.kind === "permission") {
      const cause = fillWords(shared.noAccess, { workspace });
      const message = `${own.approveFailed}. ${cause}`;
      return show({ tone: "alert", message });
    }
    return show({
      tone: "alert",
      message: failureLine(own.approveFailed, error, words.states),
      action: { label: words.states.retry, onAct: retry },
      retryAfter: error.retryAfter ?? undefined,
    });
  };
  return { done, failed };
}
// Approving's toasts (D4 §7): approved, with "Open results"; failed with its cause and Retry; refused by the role, without one.
