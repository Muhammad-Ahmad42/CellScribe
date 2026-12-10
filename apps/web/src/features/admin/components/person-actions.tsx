"use client";

import { ActionButton } from "@/components/ui/action-button";
import { fillTemplate } from "@/lib/format";

import { withheldReason } from "../lib/users-text";
import type { UsersPageWords } from "../lib/users-words";
import type { OrganisationUser } from "../schemas/users-schema";

export type PersonActionHandler = (
  person: OrganisationUser,
  action: "deactivate" | "reactivate",
  trigger: HTMLElement,
) => void;

type PersonActionsProps = {
  words: UsersPageWords;
  person: OrganisationUser;
  busy: boolean;
  block?: boolean;
  onAction: PersonActionHandler;
};

export function PersonActions(props: PersonActionsProps) {
  const { words, person, busy, block, onAction } = props;
  const action = person.state === "active" ? "deactivate" : "reactivate";
  const allowed = person.allowed_actions.includes(action);
  return (
    <ActionButton
      kind={action === "deactivate" ? "danger-quiet" : "tertiary"}
      size="sm"
      block={block}
      allowed={allowed && !busy}
      reason={allowed ? undefined : withheldReason(person, action)}
      loading={busy}
      aria-label={fillTemplate(words.names[action], {
        name: person.display_name,
      })}
      onClick={(event) => onAction(person, action, event.currentTarget)}
    >
      {words.actions[action]}
    </ActionButton>
  );
}
// A person's one action (J3 §4): "Deactivate" on an active person, "Reactivate" on a deactivated one, withheld with the API's reason.
