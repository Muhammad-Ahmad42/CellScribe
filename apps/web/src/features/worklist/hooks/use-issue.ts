"use client";

import type { CauseLabelRequest } from "../lib/worklist-types";
import { acceptCause, labelCause } from "../store/issue-actions";
import { createIssueStore } from "../store/issue-stores";
import { useWorklistResource } from "./use-worklist-resource";

export function useIssue(workspaceId: string, issueId: string) {
  const { resource, store, retry } = useWorklistResource(
    `worklist.issue:${issueId}`,
    () => createIssueStore(workspaceId, issueId),
    ["cause.labelled", "issue.created", "reset"],
  );
  return {
    resource,
    retry,
    accept: (code: string) => acceptCause(store, workspaceId, code),
    label: (body: CauseLabelRequest) => labelCause(store, workspaceId, body),
  };
}
// D4's issue read (D4 §6): its own store, refreshed on labels and resets, and accepting a likely cause.
