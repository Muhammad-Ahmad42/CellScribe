"use client";

import { approvalReasonCodeValues } from "@cellscribe/contracts";
import { useState } from "react";

import {
  type RejectValues,
  rejectOutcome,
  useRejectDraft,
} from "@/lib/approvals";
import type { AppError } from "@/lib/errors";
import { useToast } from "@/lib/toasts";

import type { HomeApprovalWords } from "../lib/approval-words";
import { focusAfterLeaving, neighbourInPage } from "../lib/focus-after";
import { APPROVALS_PAGE_SIZE } from "../lib/list-sizes";
import { closeToast } from "../lib/reject-close";
import type {
  Approval,
  ApprovalDecision,
  ApprovalSubjectType,
} from "../schemas/approval-schema";
import type { ListKey } from "../store/approvals-store";
import { useSeenItem } from "./use-seen-item";
import { useWaitingDecisions } from "./use-waiting-decisions";

type Words = Pick<HomeApprovalWords, "types" | "toasts">;

const keyOf = (type: ApprovalSubjectType | null): ListKey => ({
  view: "waiting_for_you",
  type,
  limit: APPROVALS_PAGE_SIZE,
});

function rejection(
  item: Approval,
  { reasonCode, note }: RejectValues,
): ApprovalDecision | null {
  const code = approvalReasonCodeValues.find((each) => each === reasonCode);
  if (!code) return null;
  return {
    decision: "rejected" as const,
    content_hash: item.content_hash,
    reason_code: code,
    ...(note ? { note } : {}),
  };
}

export function useQueueReject(
  words: Words,
  opened: Approval,
  type: ApprovalSubjectType | null,
  close: (focusTrigger: boolean) => void,
) {
  const [key] = useState(() => keyOf(type));
  const { list, decide } = useWaitingDecisions(words, key);
  const draft = useRejectDraft(opened.id);
  const { show } = useToast();
  const seen = useSeenItem(list, opened);
  const { status, showStatus } = seen;
  const leave = (focusTrigger: boolean) => {
    draft.drop();
    close(focusTrigger);
  };
  const failed = (item: Approval, error: AppError) => {
    const result = rejectOutcome(error);
    if (!result.close) return showStatus(result.status);
    show(closeToast(words, item, result.close));
    leave(true);
  };
  const submit = async (values: RejectValues) => {
    const item = seen.current();
    if (!seen.wasSeen(item)) return showStatus({ kind: "changed" });
    const body = rejection(item, values);
    if (!body) return;
    const neighbour = neighbourInPage(item.id);
    showStatus({ kind: "sending" });
    const outcome = await decide(item, body);
    if (!outcome.ok) return failed(item, outcome.error);
    leave(false);
    focusAfterLeaving(neighbour);
  };
  return { status, draft, submit };
}
// O7's rejection from an E7 card (O7 §3, §8): the current item is read at submit, and one not seen yet shows the changed banner first.
