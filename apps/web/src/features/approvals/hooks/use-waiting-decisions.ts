"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";

import { sendIsHeld } from "@/lib/external-sends";
import { type ToastInput, useToast } from "@/lib/toasts";

import type { HomeApprovalWords } from "../lib/approval-words";
import { failureToast, successToast } from "../lib/decision-toast";
import type { Approval, ApprovalDecision } from "../schemas/approval-schema";
import { itemIn } from "../store/approval-actions";
import type { ListKey } from "../store/approvals-store";
import {
  type DecisionContext,
  decideIn,
  type DecisionOutcome,
  useDecisionContext,
} from "./use-approval-decision";
import { useReviewHref } from "./use-review-href";

export type Pending = { id: string; kind: "approve" | "reject" } | null;

interface SendContext extends DecisionContext {
  words: Pick<HomeApprovalWords, "types" | "toasts">;
  show: (toast: ToastInput) => void;
  open: (item: Approval) => (() => void) | null;
  setPending: (pending: Pending) => void;
  setChanged: (changed: boolean) => void;
}

function retry(context: SendContext, item: Approval, body: ApprovalDecision) {
  const now = itemIn(context.list, item.id);
  if (now && now.content_hash !== body.content_hash) context.setChanged(true);
  else void send(context, item, body);
}

function report(
  context: SendContext,
  item: Approval,
  body: ApprovalDecision,
  outcome: DecisionOutcome,
) {
  const { words, show } = context;
  const links = {
    view: context.open(item),
    retry: () => retry(context, item, body),
  };
  if (outcome.ok) show(successToast(words, item, body.decision, links));
  else if (body.decision === "approved") {
    const toast = failureToast(words, item, outcome.error, links);
    if (toast) show(toast);
  }
}

async function send(
  context: SendContext,
  item: Approval,
  body: ApprovalDecision,
): Promise<DecisionOutcome> {
  const kind = body.decision === "approved" ? "approve" : "reject";
  context.setPending({ id: item.id, kind });
  const outcome = await decideIn(context, item, body);
  context.setPending(null);
  context.setChanged(!outcome.ok && outcome.error.status === 412);
  report(context, item, body, outcome);
  return outcome;
}

export function useWaitingDecisions(words: SendContext["words"], key: ListKey) {
  const decision = useDecisionContext(key);
  const hrefOf = useReviewHref();
  const router = useRouter();
  const { show } = useToast();
  const [pending, setPending] = useState<Pending>(null);
  const [changed, setChanged] = useState(false);
  const context = useMemo<SendContext>(() => {
    const open = (item: Approval) => {
      const href = hrefOf(item);
      return href ? () => router.push(href) : null;
    };
    return { ...decision, words, show, open, setPending, setChanged };
  }, [decision, words, show, hrefOf, router]);
  const approve = useCallback(
    async (item: Approval) => {
      if (item.subject_type === "external_reply") return null;
      if (sendIsHeld(item.subject_type)) return null;
      const body = { content_hash: item.content_hash };
      return send(context, item, { decision: "approved", ...body });
    },
    [context],
  );
  const decide = useCallback(
    (item: Approval, body: ApprovalDecision) => send(context, item, body),
    [context],
  );
  return { list: decision.list, pending, changed, approve, decide };
}
// Decides items waiting for the person: what is sent is bound at the press, Retry sends it again unless the item changed (E7 §7, §8).
