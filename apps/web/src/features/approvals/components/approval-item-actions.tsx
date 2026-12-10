"use client";

import { ActionButton } from "@/components/ui/action-button";
import { fillWords } from "@/lib/approvals";

import { objectOf } from "../lib/approval-text";
import { APPROVAL_TYPES } from "../lib/approval-types";
import type { ApprovalWords } from "../lib/approval-words";
import { itemAccess } from "../lib/approve-access";
import type { Approval } from "../schemas/approval-schema";
import { ReviewAction } from "./review-action";

export type PendingDecision = "approve" | "reject" | null;

export type ItemActionsProps = {
  item: Approval;
  words: ApprovalWords;
  href: string | null;
  pending: PendingDecision;
  locked: boolean;
  onApprove: (item: Approval) => void;
  onReject: (item: Approval, trigger: HTMLElement) => void;
};

const GROW = "max-tablet:grow";

export function ApprovalItemActions(props: ItemActionsProps) {
  const { item, words, href, pending, locked, onApprove, onReject } = props;
  const { card } = words;
  const object = objectOf(words.types, item);
  const sends = APPROVAL_TYPES[item.subject_type].sends;
  const access = (action: "approve" | "reject") => {
    const { allowed, reason } = itemAccess(item, action, card);
    return { allowed: allowed && !locked && pending === null, reason };
  };
  const approveName = sends ? card.approveAndSendName : card.approveName;
  return (
    <div className="ms-auto flex flex-wrap gap-2 max-tablet:ms-0 max-tablet:basis-full wide:min-w-approval-actions-wide wide:justify-end">
      <ReviewAction words={card} object={object} href={href} className={GROW} />
      <ActionButton
        {...access("approve")}
        kind="primary"
        size="sm"
        className={GROW}
        loading={pending === "approve"}
        aria-label={fillWords(approveName, { object })}
        onClick={() => onApprove(item)}
      >
        {sends ? card.approveAndSend : card.approve}
      </ActionButton>
      <ActionButton
        {...access("reject")}
        kind="danger-quiet"
        size="sm"
        className={GROW}
        loading={pending === "reject"}
        aria-label={fillWords(card.rejectName, { object })}
        onClick={(event) => onReject(item, event.currentTarget)}
      >
        {card.reject}
      </ActionButton>
    </div>
  );
}
// A card's actions (E7 §4.2, §7): Review, Approve or "Approve and send", and Reject, each disabled with its reason when not allowed.
