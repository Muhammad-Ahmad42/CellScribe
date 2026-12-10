"use client";

import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";
import { fillWords } from "@/lib/approvals";

import { itemLabel, waitingOf } from "../lib/approval-text";
import type { ApprovalWords } from "../lib/approval-words";
import type { Approval } from "../schemas/approval-schema";
import { ItemSubLine } from "./item-sub-line";
import { SpokenTime } from "./spoken-time";

type WaitingForOthersTableProps = {
  words: ApprovalWords;
  items: readonly Approval[];
  label: string;
  now: number;
};

const FIRST = "ps-card-compact-inline";
const LAST = "pe-card-compact-inline";

export function WaitingForOthersTable({
  words,
  items,
  label,
  now,
}: WaitingForOthersTableProps) {
  const { others, time } = words;
  const head = (
    <>
      <TableHeadCell className={FIRST}>{others.item}</TableHeadCell>
      <TableHeadCell>{others.waitingFor}</TableHeadCell>
      <TableHeadCell>{others.why}</TableHeadCell>
      <TableHeadCell numeric className={LAST}>
        {others.waiting}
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
      {items.map((item) => {
        const waiting = waitingOf(time, item.requested_at, now);
        return (
          <TableRow key={item.id}>
            <TableCell
              className={`${FIRST} min-w-kpi-grid py-2 whitespace-normal`}
            >
              <span className="flex flex-col">
                <span className="font-medium">
                  {itemLabel(words.types, item)}
                </span>
                <ItemSubLine item={item} words={words} />
              </span>
            </TableCell>
            <TableCell className="whitespace-normal">
              {item.approver_label}
            </TableCell>
            <TableCell className="whitespace-normal text-text-muted">
              {item.why}
            </TableCell>
            <TableCell numeric className={LAST}>
              <SpokenTime
                dateTime={waiting.iso}
                shown={waiting.short}
                spoken={fillWords(words.card.waiting, { time: waiting.long })}
              />
            </TableCell>
          </TableRow>
        );
      })}
    </Table>
  );
}
// Waiting for others (E7 §4.3): Item with its sub-line, Waiting for, Why and Waiting, in a frame that scrolls sideways; rows do not link.
