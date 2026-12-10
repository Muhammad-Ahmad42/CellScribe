"use client";

import { ActionButton } from "@/components/ui/action-button";
import { fillTemplate } from "@/lib/format";

import { withheldReason } from "../lib/users-text";
import type { UsersPageWords } from "../lib/users-words";
import type { OrganisationInvitation } from "../schemas/users-schema";

export type InvitationActionHandler = (
  invitation: OrganisationInvitation,
  action: "resend" | "withdraw",
  trigger: HTMLElement,
) => void;

type InvitationRowActionsProps = {
  words: UsersPageWords;
  invitation: OrganisationInvitation;
  busy: boolean;
  block?: boolean;
  onAction: InvitationActionHandler;
};

const OFFERED = {
  resend: ["waiting", "expired"],
  withdraw: ["waiting"],
} as const;

export function InvitationRowActions(props: InvitationRowActionsProps) {
  const { words, invitation, busy, block, onAction } = props;
  const shown = (["resend", "withdraw"] as const).filter((action) =>
    (OFFERED[action] as readonly string[]).includes(invitation.state),
  );
  if (shown.length === 0) return null;
  return (
    <div className="flex flex-wrap justify-end gap-1 max-tablet:flex-col">
      {shown.map((action) => {
        const allowed = invitation.allowed_actions.includes(action);
        return (
          <ActionButton
            key={action}
            kind="tertiary"
            size="sm"
            block={block}
            allowed={allowed && !busy}
            reason={allowed ? undefined : withheldReason(invitation, action)}
            loading={busy && action === "resend"}
            aria-label={fillTemplate(words.names[action], {
              email: invitation.email,
            })}
            onClick={(event) =>
              onAction(invitation, action, event.currentTarget)
            }
          >
            {words.actions[action]}
          </ActionButton>
        );
      })}
    </div>
  );
}
// An invitation's actions (J3 §4): "Resend" on a waiting or expired one, "Withdraw" on a waiting one, each withheld with its reason.
