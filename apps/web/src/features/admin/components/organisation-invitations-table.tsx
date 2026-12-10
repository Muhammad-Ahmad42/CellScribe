"use client";

import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";
import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import { invitationDate } from "../lib/users-text";
import type { UsersPageWords } from "../lib/users-words";
import type { OrganisationInvitation } from "../schemas/users-schema";
import { InvitationEmail } from "./invitation-email";
import {
  type InvitationActionHandler,
  InvitationRowActions,
} from "./invitation-row-actions";
import { InvitationStatePill } from "./invitation-state-pill";

export type InvitationsViewProps = {
  words: UsersPageWords;
  items: readonly OrganisationInvitation[];
  zone: string;
  busy: readonly string[];
  footer: ReactNode;
  onAction: InvitationActionHandler;
};

const FIRST = "ps-card-compact-inline";
const LAST = "pe-card-compact-inline";
const WRAPS = "align-top whitespace-normal";

export function OrganisationInvitationsTable(
  props: InvitationsViewProps & { caption: string },
) {
  const { words, items, zone, busy, footer, onAction } = props;
  const text = words.invitations;
  const head = (
    <>
      <TableHeadCell className={`w-1/4 ${FIRST}`}>{text.email}</TableHeadCell>
      <TableHeadCell>{text.workspace}</TableHeadCell>
      <TableHeadCell>{text.role}</TableHeadCell>
      <TableHeadCell>{text.invitedBy}</TableHeadCell>
      <TableHeadCell className="w-3/20">{text.state}</TableHeadCell>
      <TableHeadCell className="w-3/20">{text.date}</TableHeadCell>
      <TableHeadCell className={`w-3/20 ${LAST}`}>
        <VisuallyHidden>{text.actions}</VisuallyHidden>
      </TableHeadCell>
    </>
  );
  return (
    <Card
      padding="none"
      className="flex min-w-0 flex-col overflow-hidden max-tablet:hidden"
    >
      <Table
        head={head}
        caption={props.caption}
        framed={false}
        fixed
        stickyHead
        scroll
        minWidth="card-table"
      >
        {items.map((item) => (
          <TableRow key={item.id}>
            <TableCell className={`overflow-hidden align-top ${FIRST}`}>
              <InvitationEmail email={item.email} />
            </TableCell>
            <TableCell className={WRAPS}>{item.workspace_name}</TableCell>
            <TableCell className={WRAPS}>{item.role}</TableCell>
            <TableCell className={WRAPS}>{item.invited_by.name}</TableCell>
            <TableCell className="align-top">
              <InvitationStatePill
                state={item.state}
                label={text.states[item.state]}
              />
            </TableCell>
            <TableCell className={`${WRAPS} tabular-nums`}>
              {invitationDate(text.dates, item, zone)}
            </TableCell>
            <TableCell className={`align-top ${LAST}`}>
              <InvitationRowActions
                words={words}
                invitation={item}
                busy={busy.includes(item.id)}
                onAction={onAction}
              />
            </TableCell>
          </TableRow>
        ))}
      </Table>
      {footer ? (
        <div className="border-t border-border px-card-compact-inline py-2">
          {footer}
        </div>
      ) : null}
    </Card>
  );
}
// J3's Invitations table (J3 §4) in a card: email, workspace, role, who invited, state, dates and the row's actions.
