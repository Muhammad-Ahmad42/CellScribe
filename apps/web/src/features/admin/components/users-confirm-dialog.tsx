"use client";

import { ConfirmDialog } from "@/components/overlays/confirm-dialog";
import { fillTemplate } from "@/lib/format";

import type { UsersPageWords } from "../lib/users-words";
import type {
  OrganisationInvitation,
  OrganisationUser,
} from "../schemas/users-schema";
import { DeactivateBody } from "./deactivate-body";

export type UsersConfirmation =
  | { kind: "deactivate"; person: OrganisationUser }
  | { kind: "withdraw"; invitation: OrganisationInvitation };

export type UsersConfirmDialogProps = {
  words: UsersPageWords;
  confirmation: UsersConfirmation;
  organisation: string;
  zone: string;
  onConfirm: () => void;
  onClose: () => void;
};

export function UsersConfirmDialog(props: UsersConfirmDialogProps) {
  const { words, confirmation, organisation, zone } = props;
  const shared = {
    open: true,
    onConfirm: props.onConfirm,
    onOpenChange: (open: boolean) => {
      if (!open) props.onClose();
    },
  };
  if (confirmation.kind === "withdraw") {
    const text = words.withdrawDialog;
    const { email } = confirmation.invitation;
    return (
      <ConfirmDialog
        {...shared}
        title={fillTemplate(text.title, { email })}
        body={text.body}
        keepLabel={text.keep}
        confirmLabel={text.confirm}
      />
    );
  }
  const text = words.deactivateDialog;
  const { person } = confirmation;
  return (
    <ConfirmDialog
      {...shared}
      title={fillTemplate(text.title, { name: person.display_name })}
      body={<DeactivateBody {...{ words: text, person, organisation, zone }} />}
      keepLabel={text.keep}
      confirmLabel={text.confirm}
    />
  );
}
// O13's short form over J3 (J3 §9): "Deactivate {name}?" with what is lost, or "Withdraw the invitation for {email}?".
