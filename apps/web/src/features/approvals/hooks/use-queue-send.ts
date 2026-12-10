"use client";

import { useRouter } from "next/navigation";

import type { SendOpening } from "@/components/overlays/confirm-send";
import {
  type SendClose,
  type SendDecide,
  sendClosesOnFailure,
} from "@/lib/approvals";
import { appError } from "@/lib/errors";
import { type ToastInput, useToast } from "@/lib/toasts";

import type { HomeApprovalWords } from "../lib/approval-words";
import { failureToast, successToast } from "../lib/decision-toast";
import { focusAfterLeaving } from "../lib/focus-after";
import { APPROVALS_PAGE_SIZE } from "../lib/list-sizes";
import type { Approval, ApprovalSubjectType } from "../schemas/approval-schema";
import {
  type DecisionContext,
  decideIn,
  useDecisionContext,
} from "./use-approval-decision";
import { useReviewHref } from "./use-review-href";
import type { Sending } from "./use-send-opener";

type Words = Pick<HomeApprovalWords, "types" | "toasts">;

const NOTHING: SendDecide = async () => ({
  ok: false,
  error: appError("defect", { title: "No reply is open for sending." }),
});

function decider(
  item: Approval,
  words: Words,
  context: DecisionContext,
  say: (toast: ToastInput) => void,
  view: (() => void) | null,
): SendDecide {
  return async (contentHash) => {
    const body = { decision: "approved" as const, content_hash: contentHash };
    const outcome = await decideIn(context, item, body);
    const links = { view, retry: () => undefined };
    if (outcome.ok) say(successToast(words, item, "approved", links));
    else if (sendClosesOnFailure(outcome.error)) {
      const toast = failureToast(words, item, outcome.error, links);
      if (toast) say(toast);
    }
    return outcome.ok ? { ok: true, data: null } : outcome;
  };
}

export function useQueueSend(
  words: Words,
  type: ApprovalSubjectType | null,
  sending: Sending | null,
  done: () => void,
) {
  const key = {
    view: "waiting_for_you" as const,
    type,
    limit: APPROVALS_PAGE_SIZE,
  };
  const context = useDecisionContext(key);
  const hrefOf = useReviewHref();
  const router = useRouter();
  const { show } = useToast();
  const item = sending?.item ?? null;
  const href = item ? hrefOf(item) : null;
  const opening: SendOpening | null = item
    ? {
        approvalId: item.id,
        subjectType: "external_reply",
        secondary: "cancel",
      }
    : null;
  const view = href ? () => router.push(href) : null;
  const decide = item ? decider(item, words, context, show, view) : NOTHING;
  const close = (how: SendClose) => {
    done();
    if (how.kind === "sent") focusAfterLeaving(sending?.neighbour ?? null);
  };
  return { opening, decide, close };
}
// O6 over E7 (E7 §9): opened by "Approve and send" on an external reply card; it decides on the hash O6 showed and toasts the result.
