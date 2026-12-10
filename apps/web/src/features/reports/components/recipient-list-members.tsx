"use client";

import { Button } from "@/components/ui/button";
import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";
import { fillTemplate, formatInstantDayWithYear } from "@/lib/format";

import type { LineContext } from "../lib/recipient-list-lines";
import type { ListMember } from "../schemas/recipient-list-admin-schema";
import { RecipientListMemberName } from "./recipient-list-member-name";

type RecipientListMembersProps = {
  listName: string;
  count: number;
  members: ListMember[];
  hasMore: boolean;
  loadingMore: boolean;
  context: LineContext;
  onShowMore: () => void;
};

export function RecipientListMembers(props: RecipientListMembersProps) {
  const { listName, count, members, context } = props;
  const { drawer } = context.words;
  const day = (member: ListMember) =>
    formatInstantDayWithYear(member.added_at, context.zone);
  const head = [drawer.name, drawer.address, drawer.added].map((label) => (
    <TableHeadCell key={label}>{label}</TableHeadCell>
  ));
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-label tracking-label text-text-muted">
        {fillTemplate(drawer.members, { count })}
      </h3>
      <Table
        density="compact"
        stickyHead
        caption={fillTemplate(drawer.caption, { list: listName })}
        head={head}
        className="max-tablet:hidden"
      >
        {members.map((member) => (
          <TableRow key={member.address}>
            <TableCell>
              <RecipientListMemberName member={member} words={drawer} />
            </TableCell>
            <TableCell>
              <bdi>{member.address}</bdi>
            </TableCell>
            <TableCell className="tabular-nums">{day(member)}</TableCell>
          </TableRow>
        ))}
      </Table>
      <ul className="flex flex-col gap-2 tablet:hidden">
        {members.map((member) => (
          <li
            key={member.address}
            className="flex flex-col gap-1 rounded-md border border-border p-3 text-secondary"
          >
            <span className="font-medium">
              <RecipientListMemberName member={member} words={drawer} />
            </span>
            <bdi className="wrap-anywhere">{member.address}</bdi>
            <span className="text-text-muted tabular-nums">
              {fillTemplate(drawer.addedOn, { date: day(member) })}
            </span>
          </li>
        ))}
      </ul>
      {props.hasMore ? (
        <Button
          kind="tertiary"
          size="sm"
          className="self-start"
          loading={props.loadingMore}
          onClick={props.onShowMore}
        >
          {drawer.showMoreMembers}
        </Button>
      ) : null}
    </section>
  );
}
// The list's members in J11's drawer (J11 §4 item 6, §10): a compact table with a caption, cards on a phone, "Show more members".
