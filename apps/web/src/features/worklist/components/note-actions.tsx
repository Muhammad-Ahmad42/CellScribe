import type { Ref } from "react";

import { ActionButton } from "@/components/ui/action-button";
import { checkGlyph, penLineGlyph } from "@/components/ui/icons";

import type { IssueWords } from "../lib/issue-words";
import { withheldReason } from "../lib/withheld-reason";
import type { Note } from "../lib/worklist-types";

type NoteActionsProps = {
  note: Note;
  words: IssueWords;
  approving: boolean;
  editRef: Ref<HTMLButtonElement>;
  rejectRef: Ref<HTMLButtonElement>;
  onApprove: () => void;
  onEdit: () => void;
  onReject: () => void;
};

export function NoteActions({
  note,
  words,
  approving,
  editRef,
  rejectRef,
  onApprove,
  onEdit,
  onReject,
}: NoteActionsProps) {
  const { own } = words;
  const allowed = (action: Note["allowed_actions"][number]) =>
    note.allowed_actions.includes(action);
  const reason = (action: string) =>
    withheldReason(note.withheld_actions, action, own);
  return (
    <div className="flex flex-col gap-2 border-t border-border pt-card-actions">
      <ActionButton
        kind="primary"
        block
        icon={checkGlyph}
        loading={approving}
        allowed={allowed("approve")}
        reason={reason("approve")}
        onClick={onApprove}
      >
        {own.approve}
      </ActionButton>
      <div className="flex gap-2">
        <ActionButton
          ref={editRef}
          icon={penLineGlyph}
          className="flex-1"
          allowed={allowed("edit") && !approving}
          reason={reason("edit")}
          onClick={onEdit}
        >
          {own.edit}
        </ActionButton>
        <ActionButton
          ref={rejectRef}
          kind="danger-quiet"
          className="flex-1"
          allowed={allowed("reject") && !approving}
          reason={reason("reject")}
          onClick={onReject}
        >
          {own.rejectNote}
        </ActionButton>
      </div>
      <span className="text-meta text-text-muted">{own.hint}</span>
    </div>
  );
}
// The note's actions (D4 §4.1, §7): Approve note, Edit and Reject, each disabled with its reason when withheld, and the hint.
