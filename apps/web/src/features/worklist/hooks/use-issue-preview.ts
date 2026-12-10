"use client";

import { parseAsString, useQueryState } from "nuqs";

import { createPreviewStore, previewKey } from "../store/issue-preview-store";
import { useWorklistResource } from "./use-worklist-resource";

const EVENTS = ["reset"] as const;

export function useIssueParam() {
  const [issue, setIssue] = useQueryState("issue", parseAsString);
  return {
    issue,
    open: (id: string) => void setIssue(id, { history: "push" }),
    follow: (id: string) => void setIssue(id, { history: "replace" }),
    close: () => void setIssue(null, { history: "replace" }),
  };
}

export function usePreviewIssue(workspaceId: string, issueId: string) {
  return useWorklistResource(
    previewKey(issueId),
    () => createPreviewStore(workspaceId, issueId),
    EVENTS,
  );
}
// O16's address and read (O16 §1, §6): ?issue= pushed on open, replaced by j and k, removed on close; the issue held per ID.
