"use client";

import type { Ref } from "react";

import { ActionButton } from "@/components/ui/action-button";
import { penLineGlyph, sendAltGlyph } from "@/components/ui/icons";

import { actionAccess, type ReplyAction } from "../lib/action-access";
import type { ReplyWords } from "../lib/reply-words";
import type { Reply } from "../schemas/reply-schema";

export type ReplyPending = "approve" | "reject" | null;

type ReplyActionsProps = {
  reply: Reply;
  words: ReplyWords["actions"];
  pending: ReplyPending;
  editButton: Ref<HTMLButtonElement>;
  onApprove: () => void;
  onEdit: () => void;
  onReject: (trigger: HTMLElement) => void;
};

const FULL = "max-tablet:w-full";

export function ReplyActions(props: ReplyActionsProps) {
  const { reply, words, pending, editButton } = props;
  const { onApprove, onEdit, onReject } = props;
  const accessTo = (action: ReplyAction) => {
    const { allowed, reason } = actionAccess(reply, action, words);
    return { allowed: allowed && pending === null, reason };
  };
  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-border pt-card-actions">
      <ActionButton
        kind="primary"
        icon={sendAltGlyph}
        className={FULL}
        {...accessTo("approve")}
        loading={pending === "approve"}
        onClick={onApprove}
      >
        {words.approve}
      </ActionButton>
      <ActionButton
        ref={editButton}
        icon={penLineGlyph}
        className={FULL}
        {...accessTo("edit")}
        onClick={onEdit}
      >
        {words.edit}
      </ActionButton>
      <span className="flex-1 max-tablet:hidden" />
      <ActionButton
        kind="danger-quiet"
        className={FULL}
        {...accessTo("reject")}
        loading={pending === "reject"}
        onClick={(event) => onReject(event.currentTarget)}
      >
        {words.reject}
      </ActionButton>
    </div>
  );
}
// The draft's actions (F5 §7): "Approve and send", "Edit" and "Reject", each disabled with its reason when the reply does not allow it.
