"use client";

import {
  createSignatureIssuesStore,
  createSignaturesStore,
  type SignaturesView,
} from "../store/fault-signature-stores";
import { useWorklistResource } from "./use-worklist-resource";

export function useFaultSignatures(
  workspaceId: string,
  view: SignaturesView,
  allowed: boolean,
) {
  return useWorklistResource(
    `worklist.fault-signatures:${view.family ?? "all"}:${view.sort}`,
    () => createSignaturesStore(workspaceId, view),
    ["issue.created", "reset"],
    allowed,
  );
}

export function useSignatureIssues(
  workspaceId: string,
  signatureId: string,
  enabled: boolean,
) {
  return useWorklistResource(
    `worklist.signature-issues:${signatureId}`,
    () => createSignatureIssuesStore(workspaceId, signatureId),
    ["issue.created", "reset"],
    enabled,
  );
}
// The selector hooks of D7's reads: the rules for a family and sort, and one rule's latest issues, read only when allowed.
