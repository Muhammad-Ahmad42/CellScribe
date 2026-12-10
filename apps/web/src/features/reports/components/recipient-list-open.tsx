"use client";

import { useState } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import type { RejectWords } from "@/lib/approvals";
import { fillTemplate } from "@/lib/format";

import { useRecipientListDecide } from "../hooks/use-recipient-list-decide";
import { useRecipientListView } from "../hooks/use-recipient-list-view";
import type { LineContext } from "../lib/recipient-list-lines";
import type { ListChange } from "../schemas/recipient-list-admin-schema";
import {
  changeBody,
  editValues,
} from "../schemas/recipient-list-change-schema";
import { RecipientListEditor } from "./recipient-list-editor";
import { RecipientListOpenView } from "./recipient-list-open-view";
import { RecipientListReject } from "./recipient-list-reject";

export type RecipientListOpenProps = {
  workspaceId: string;
  listId: string;
  closedId: string | null;
  context: LineContext;
  reject: RejectWords;
  access: AccessWords;
  onChanged: () => void;
  onClose: () => void;
};

export function RecipientListOpen(props: RecipientListOpenProps) {
  const { workspaceId, listId, context } = props;
  const { words } = context;
  const view = useRecipientListView(workspaceId, listId);
  const [editing, setEditing] = useState(false);
  const [rejecting, setRejecting] = useState<ListChange | null>(null);
  const [closedId, setClosedId] = useState(props.closedId);
  const decided = (change: ListChange) => {
    setClosedId(change.id);
    props.onChanged();
  };
  const decide = useRecipientListDecide(view, words, decided);
  const data = view.resource.data;
  if (editing && data) {
    const { name } = data.detail;
    return (
      <RecipientListEditor
        title={fillTemplate(words.form.editHead, { name })}
        initial={editValues(name, data.members)}
        original={name}
        words={words}
        showKind={false}
        send={async (values) => ({
          outcome: await view.propose(changeBody(values, name)),
          name,
        })}
        onSent={() => {
          setEditing(false);
          props.onChanged();
        }}
        onCancel={() => setEditing(false)}
        onClose={props.onClose}
      />
    );
  }
  return (
    <>
      <RecipientListOpenView
        {...props}
        view={view}
        closedId={closedId}
        busy={decide.busy}
        onEdit={() => setEditing(true)}
        onApprove={(change) => void decide.approve(change)}
        onReject={setRejecting}
        onWithdraw={(change) =>
          void decide.withdraw(change).then(props.onChanged)
        }
      />
      {rejecting ? (
        <RecipientListReject
          change={rejecting}
          words={words}
          reject={props.reject}
          decide={view.decide}
          onClose={(done) => {
            setRejecting(null);
            if (done) decided(rejecting);
          }}
        />
      ) : null}
    </>
  );
}
// One list open in J11's drawer (J11 §7): its view or its edit form, Approve, Withdraw, and O7 for Reject, the decided line after.
