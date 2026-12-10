"use client";

import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";
import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";

import { dateText } from "../lib/invitation-text";
import type { PageWords } from "../lib/page-words";
import type { Invitation } from "../schemas/invitation-schema";
import { InvitationEmail } from "./invitation-email";
import { InvitationStatePill } from "./invitation-state-pill";

type InvitationTableProps = {
  words: PageWords;
  caption: string;
  items: readonly Invitation[];
  zone: string;
  footer: ReactNode;
};

const FIRST = "ps-card-compact-inline";
const LAST = "pe-card-compact-inline";
const WRAPS = "whitespace-normal wrap-anywhere";

export function InvitationTable({
  words,
  caption,
  items,
  zone,
  footer,
}: InvitationTableProps) {
  const { columns } = words;
  const head = (
    <>
      <TableHeadCell className={FIRST}>{columns.email}</TableHeadCell>
      <TableHeadCell className="w-7/50">{columns.role}</TableHeadCell>
      <TableHeadCell className="w-3/20">{columns.workspace}</TableHeadCell>
      <TableHeadCell className="w-11/50">{columns.state}</TableHeadCell>
      <TableHeadCell className={`w-1/5 ${LAST}`}>{columns.date}</TableHeadCell>
    </>
  );
  return (
    <Card
      padding="none"
      className="flex min-w-0 flex-col overflow-hidden max-tablet:hidden"
    >
      <Table
        head={head}
        caption={caption}
        framed={false}
        fixed
        stickyHead
        scroller="inner"
      >
        {items.map((item) => (
          <TableRow key={item.id}>
            <TableCell className={`overflow-hidden ${FIRST}`}>
              <InvitationEmail email={item.email} />
            </TableCell>
            <TableCell className={WRAPS}>{item.role}</TableCell>
            <TableCell className={WRAPS}>{item.workspace_name}</TableCell>
            <TableCell>
              <InvitationStatePill
                state={item.state}
                label={words.states[item.state]}
              />
            </TableCell>
            <TableCell className={`${WRAPS} ${LAST}`}>
              {dateText(words.dates, item, zone)}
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
// B6's table (B6 §4) in a card, with a sticky header and a footer row: Email takes what is left and is cut with a Tooltip.
