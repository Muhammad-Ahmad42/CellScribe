"use client";

import type { Ref } from "react";

import { ActionButton } from "@/components/ui/action-button";
import { pencilGlyph, sendGlyph } from "@/components/ui/icons";

import type { ComplaintWords } from "../lib/complaints-words";
import type { Complaint } from "../schemas/complaint-schema";

type ComplaintActionsProps = {
  complaint: Complaint;
  words: ComplaintWords;
  pending: boolean;
  dirty: boolean;
  editButton: Ref<HTMLButtonElement>;
  onSend: () => void;
  onEdit: () => void;
};

const FULL = "max-tablet:w-full";

function reasonFor(complaint: Complaint, action: string) {
  return complaint.withheld_actions.find((each) => each.action === action)
    ?.reason;
}

export function ComplaintActions(props: ComplaintActionsProps) {
  const { complaint, words, pending, dirty, editButton } = props;
  const { allowed_actions: allowed } = complaint;
  const canSend = allowed.includes("send_for_approval");
  const canEdit = allowed.includes("reply");
  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-border pt-card-actions">
      <ActionButton
        kind="primary"
        icon={sendGlyph}
        className={FULL}
        allowed={canSend && !dirty && !pending}
        reason={
          canSend && dirty
            ? words.view.draft.saveFirst
            : reasonFor(complaint, "send_for_approval")
        }
        loading={pending}
        onClick={props.onSend}
      >
        {words.view.draft.send}
      </ActionButton>
      <ActionButton
        ref={editButton}
        icon={pencilGlyph}
        className={FULL}
        allowed={canEdit && !pending}
        reason={reasonFor(complaint, "reply")}
        onClick={props.onEdit}
      >
        {words.reply.actions.edit}
      </ActionButton>
    </div>
  );
}
// The draft's actions (F8 §7): "Send for approval" and "Edit", each disabled with its reason, and the first held while a change is unsaved.
