"use client";

import { parseAsString, useQueryState } from "nuqs";

import { useRead } from "@/lib/reads";

import { askIssueSource } from "../store/ask-issue-store";

const NONE = "none";

export function useIssueContext(workspaceId: string) {
  const [issueId, setIssue] = useQueryState("issue", parseAsString);
  const label = useRead(
    askIssueSource(workspaceId, issueId ?? NONE),
    Boolean(issueId),
  );
  return {
    issueId,
    label: issueId ? label.resource : null,
    remove: () => void setIssue(null, { history: "replace" }),
  };
}
// The issue in context (D11 §7): ?issue= from the address, its label read for the chip, and removing it from the address.
