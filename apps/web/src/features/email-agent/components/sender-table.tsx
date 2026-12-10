"use client";

import type { ReactNode } from "react";

import { Pill } from "@/components/ui/pill";
import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { AgentSettingsWords } from "../lib/agent-settings-words";
import type { SenderRowView } from "../lib/sender-row-view";
import { SenderRemoveButton } from "./sender-remove-button";

export type SenderViewProps = {
  words: AgentSettingsWords["senders"];
  rows: readonly SenderRowView[];
  allowed: boolean;
  reason?: string;
  footer: ReactNode;
  onRemove: (row: SenderRowView) => void;
};

export function SenderTable(props: SenderViewProps) {
  const { words, rows } = props;
  const head = (
    <>
      <TableHeadCell scope="col" className="w-2/5">
        {words.sender}
      </TableHeadCell>
      <TableHeadCell scope="col">{words.note}</TableHeadCell>
      <TableHeadCell scope="col">{words.addedBy}</TableHeadCell>
      <TableHeadCell scope="col">{words.added}</TableHeadCell>
      <TableHeadCell scope="col" className="w-1/6">
        <VisuallyHidden>{words.actions}</VisuallyHidden>
      </TableHeadCell>
    </>
  );
  return (
    <div className="flex min-w-0 flex-col max-tablet:hidden">
      <Table head={head} caption={words.caption} fixed stickyHead scroll>
        {rows.map((row) => (
          <TableRow key={row.entry.id}>
            <TableCell className="whitespace-normal">
              <span className="flex flex-wrap items-center gap-2">
                <bdi className="min-w-0 wrap-anywhere">{row.pattern}</bdi>
                {row.domain ? (
                  <Pill tone="neutral" size="sm">
                    {words.domain}
                  </Pill>
                ) : null}
              </span>
            </TableCell>
            <TableCell className="whitespace-normal text-text-muted">
              {row.note}
            </TableCell>
            <TableCell className="whitespace-normal">{row.addedBy}</TableCell>
            <TableCell className="tabular-nums">
              <span aria-hidden="true">{row.day}</span>
              <VisuallyHidden>{row.when}</VisuallyHidden>
            </TableCell>
            <TableCell className="text-end">
              <SenderRemoveButton {...props} row={row} label={words.remove} />
            </TableCell>
          </TableRow>
        ))}
      </Table>
      {props.footer}
    </div>
  );
}
// The allowlist table from tablet up (J10 §4, §12): Sender with its Domain pill, Note, Added by, Added and Remove, newest first.
