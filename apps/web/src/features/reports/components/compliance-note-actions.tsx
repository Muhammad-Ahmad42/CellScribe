"use client";

import type { Ref } from "react";

import { ActionButton } from "@/components/ui/action-button";
import { fillTemplate } from "@/lib/format";

import {
  type ActionState,
  packAction,
  editAction,
} from "../lib/compliance-actions";
import { leadOf } from "../lib/compliance-view";
import type { ComplianceWords } from "../lib/compliance-words";
import type { CompliancePack } from "../schemas/compliance-pack-schema";

type ComplianceNoteActionsProps = {
  pack: CompliancePack;
  words: ComplianceWords;
  busy: boolean;
  editRef: Ref<HTMLButtonElement>;
  onEdit: () => void;
  onSubmit: () => void;
  onApprove: () => void;
  onReject: () => void;
};

const reasonOf = (state: ActionState) =>
  state.kind === "withheld" ? state.reason : undefined;

export function ComplianceNoteActions(props: ComplianceNoteActionsProps) {
  const { pack, words, busy, editRef } = props;
  const edit = editAction(pack);
  const submit = packAction(pack, "submit");
  const approve = packAction(pack, "approve");
  const reject = packAction(pack, "reject");
  const { actions } = words;
  const lead = leadOf(pack.label).toLocaleLowerCase();
  return (
    <div className="flex flex-col gap-2 tablet:flex-row tablet:flex-wrap max-tablet:[&>*]:w-full">
      {submit.kind === "hidden" ? null : (
        <ActionButton
          kind="primary"
          allowed={submit.kind === "allowed" && !busy}
          reason={reasonOf(submit)}
          loading={busy}
          onClick={props.onSubmit}
        >
          {actions.submit}
        </ActionButton>
      )}
      {approve.kind === "hidden" ? null : (
        <ActionButton
          kind="primary"
          allowed={approve.kind === "allowed" && !busy}
          reason={reasonOf(approve)}
          aria-label={fillTemplate(actions.approveName, { lead })}
          onClick={props.onApprove}
        >
          {actions.approve}
        </ActionButton>
      )}
      {edit.kind === "hidden" ? null : (
        <ActionButton
          ref={editRef}
          allowed={edit.kind === "allowed"}
          reason={reasonOf(edit)}
          onClick={props.onEdit}
        >
          {words.note.edit}
        </ActionButton>
      )}
      {reject.kind === "hidden" ? null : (
        <ActionButton
          kind="danger-quiet"
          allowed={reject.kind === "allowed" && !busy}
          reason={reasonOf(reject)}
          onClick={props.onReject}
        >
          {actions.reject}
        </ActionButton>
      )}
    </div>
  );
}
// The cover note's actions (G3 §7): each shown as the API offers it, disabled with its reason when withheld, hidden when neither.
