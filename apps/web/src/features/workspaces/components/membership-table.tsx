"use client";

import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";
import { Table } from "@/components/ui/table";

import type { RowEvents, RowView } from "../lib/access-row-view";
import type { WorkspaceAccessWords } from "../lib/workspace-access-words";
import { MembershipCard } from "./membership-card";
import { MembershipRow } from "./membership-row";
import { MembershipTableHead } from "./membership-table-head";

type MembershipTableProps = {
  words: WorkspaceAccessWords["table"];
  caption: string;
  views: readonly RowView[];
  events: RowEvents;
  zone: string;
  footer: ReactNode;
};

export function MembershipTable(props: MembershipTableProps) {
  const { words, caption, views, events, zone, footer } = props;
  return (
    <>
      <Card
        padding="none"
        className="flex min-w-0 flex-col overflow-hidden max-tablet:hidden"
      >
        <Table
          head={<MembershipTableHead words={words} />}
          caption={caption}
          framed={false}
          fixed
          stickyHead
          scroll
          minWidth="card-table"
          scroller="frame"
        >
          {views.map((view) => (
            <MembershipRow
              key={view.row.id}
              {...view}
              {...events}
              {...{ words, zone }}
            />
          ))}
        </Table>
        {footer ? (
          <div className="border-t border-border px-card-compact-inline py-2">
            {footer}
          </div>
        ) : null}
      </Card>
      <div className="flex flex-col gap-3 tablet:hidden">
        <ul aria-label={caption} className="flex flex-col gap-3">
          {views.map((view) => (
            <MembershipCard
              key={view.row.id}
              {...view}
              {...events}
              {...{ words, zone }}
            />
          ))}
        </ul>
        {footer ? <Card padding="compact">{footer}</Card> : null}
      </div>
    </>
  );
}
// I2's memberships (I2 §4, §10): a table in a card with a sticky header and "Show more" below it, or one card per row on a phone.
