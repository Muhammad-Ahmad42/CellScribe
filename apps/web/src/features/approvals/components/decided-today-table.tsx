"use client";

import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";

import { clockOf, itemLabel } from "../lib/approval-text";
import type { ApprovalWords } from "../lib/approval-words";
import type { Approval } from "../schemas/approval-schema";
import { DecidedBy } from "./decided-by";
import { DecisionPill } from "./decision-pill";
import { ZoneTip } from "./zone-tip";

export type DecidedTodayProps = {
  words: ApprovalWords;
  items: readonly Approval[];
  label: string;
  zone: string;
  zoneName: string;
  userId: string | null;
};

const FIRST = "ps-card-compact-inline";
const LAST = "pe-card-compact-inline";

export function DecidedTodayTable(props: DecidedTodayProps) {
  const { words, items, label, zone, zoneName, userId } = props;
  const { decided } = words;
  const head = (
    <>
      <TableHeadCell className={FIRST}>{decided.item}</TableHeadCell>
      <TableHeadCell>{decided.decision}</TableHeadCell>
      <TableHeadCell>{decided.by}</TableHeadCell>
      <TableHeadCell numeric className={LAST}>
        <ZoneTip label={decided.at} zone={zoneName} />
      </TableHeadCell>
    </>
  );
  return (
    <Table
      head={head}
      minWidth="signature-table"
      scroller="inner"
      aria-label={label}
      className="max-tablet:hidden"
    >
      {items.map((item) => (
        <TableRow key={item.id}>
          <TableCell className={`${FIRST} font-medium whitespace-normal`}>
            {itemLabel(words.types, item)}
          </TableCell>
          <TableCell>
            <DecisionPill item={item} words={decided} />
          </TableCell>
          <TableCell>
            <DecidedBy item={item} userId={userId} words={decided} />
          </TableCell>
          <TableCell numeric className={LAST}>
            {item.decided_at ? (
              <time dateTime={item.decided_at}>
                {clockOf(item.decided_at, zone)}
              </time>
            ) : null}
          </TableCell>
        </TableRow>
      ))}
    </Table>
  );
}
// Decided today (E7 §4.3): Item, the decision's pill, who decided ("You" for the person) and when, the zone named on the At header.
