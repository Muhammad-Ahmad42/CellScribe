"use client";

import { Card } from "@/components/ui/card";
import { fillTemplate } from "@/lib/format";

import { invitationDate } from "../lib/users-text";
import { InvitationRowActions } from "./invitation-row-actions";
import { InvitationStatePill } from "./invitation-state-pill";
import type { InvitationsViewProps } from "./organisation-invitations-table";

export function OrganisationInvitationCards(props: InvitationsViewProps) {
  const { words, items, zone, busy, footer, onAction } = props;
  const text = words.invitations;
  return (
    <div className="flex flex-col gap-3 tablet:hidden">
      <ul aria-label={text.list} className="flex flex-col gap-3">
        {items.map((item) => (
          <Card
            asChild
            key={item.id}
            padding="compact"
            className="flex flex-col gap-2"
          >
            <li aria-label={item.email}>
              <span className="font-medium wrap-anywhere">{item.email}</span>
              <span className="text-secondary text-text-muted">
                {fillTemplate(text.rowLine, {
                  role: item.role,
                  workspace: item.workspace_name,
                  name: item.invited_by.name,
                })}
              </span>
              <span className="flex flex-wrap items-center justify-between gap-3">
                <InvitationStatePill
                  state={item.state}
                  label={text.states[item.state]}
                />
                <span className="text-secondary text-text-muted tabular-nums">
                  {invitationDate(text.dates, item, zone)}
                </span>
              </span>
              <InvitationRowActions
                words={words}
                invitation={item}
                busy={busy.includes(item.id)}
                block
                onAction={onAction}
              />
            </li>
          </Card>
        ))}
      </ul>
      {footer ? <Card padding="compact">{footer}</Card> : null}
    </div>
  );
}
// J3's invitations on a phone (J3 §10): the email, the role line with who invited, the pill and date, then full-width actions.
