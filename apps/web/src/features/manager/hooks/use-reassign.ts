"use client";

import { useState } from "react";

import {
  type AccessWords,
  causeLine,
} from "@/components/feedback/access-words";
import type { AppError } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";
import { useToast } from "@/lib/toasts";

import type { TeamWorkloadWords } from "../lib/team-workload-words";
import type { PersonRef, QueueIssue } from "../schemas/team-workload-schema";
import { reassignIssue } from "../store/team-workload-store";
import { useQueueStore } from "./use-team-workload";

type Refresh = { queue: () => void; workload: () => void };

function failureMessage(
  error: AppError,
  cell: string,
  words: TeamWorkloadWords,
  access: AccessWords,
) {
  if (error.kind === "conflict") {
    return fillTemplate(words.toasts.conflict, { cell });
  }
  const cause = causeLine(error, access);
  return fillTemplate(words.toasts.failed, { cell, cause });
}

export function useReassign(
  workspaceId: string,
  person: string | null,
  words: TeamWorkloadWords,
  access: AccessWords,
  refresh: Refresh,
) {
  const store = useQueueStore(workspaceId, person);
  const { show } = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const reassign = async (issue: QueueIssue, to: PersonRef) => {
    const cell = issue.cell.name;
    setBusy(issue.issue_id);
    const outcome = await reassignIssue(store, workspaceId, issue, to.id);
    setBusy(null);
    if (outcome.ok) {
      refresh.workload();
      const message = fillTemplate(words.toasts.reassigned, {
        cell,
        name: to.name,
      });
      return show({ tone: "status", message });
    }
    if (outcome.error.kind === "conflict") {
      refresh.queue();
      refresh.workload();
    }
    const message = failureMessage(outcome.error, cell, words, access);
    show({ tone: "alert", message });
  };
  return { busy, reassign };
}
// H2's reassign (H2 §7): D2's PATCH from a queue row, one at a time, with the toast of what happened and a refresh after a conflict.
