"use client";

import { useId } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { chevronDownGlyph } from "@/components/ui/icons";
import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";
import { fillTemplate } from "@/lib/format";

import { useFailureToast } from "../hooks/use-failure-toast";
import { useLoadRejects } from "../hooks/use-load-rejects";
import type { LoadHealthWords } from "../lib/load-health-words";
import type { RejectPage } from "../schemas/load-health-schema";

type LoadHealthRejectsProps = {
  workspaceId: string;
  loadId: string;
  first: RejectPage;
  words: LoadHealthWords["rejects"];
};

export function LoadHealthRejects(props: LoadHealthRejectsProps) {
  const { workspaceId, loadId, first, words } = props;
  const titleId = useId();
  const rejects = useLoadRejects(workspaceId, loadId, first);
  const { columns } = words;
  const file = rejects.fileName;
  useFailureToast(rejects.error, {
    message: words.moreFailed,
    retryLabel: words.retry,
    onRetry: rejects.showMore,
  });
  const head = (
    <>
      <TableHeadCell numeric className="ps-card-inline">
        {columns.row}
      </TableHeadCell>
      <TableHeadCell>{columns.column}</TableHeadCell>
      <TableHeadCell>{columns.reason}</TableHeadCell>
    </>
  );
  return (
    <Card asChild padding="none" className="flex flex-col overflow-hidden">
      <section aria-labelledby={titleId}>
        <div className="flex flex-col ps-card-inline pe-4 pt-card-head-start pb-3">
          <h2 id={titleId} className="text-card-heading">
            {fillTemplate(words.title, { file })}
          </h2>
          <span className="text-meta text-text-muted">{words.hint}</span>
        </div>
        <Table
          framed={false}
          stickyHead
          density="compact"
          caption={fillTemplate(words.caption, { file })}
          minWidth="card-table"
          head={head}
          className="max-tablet:hidden"
        >
          {rejects.rows.map((row) => (
            <TableRow key={row.row}>
              <TableCell numeric className="ps-card-inline">
                {row.row}
              </TableCell>
              <TableCell>{row.column}</TableCell>
              <TableCell>{row.reason.text}</TableCell>
            </TableRow>
          ))}
        </Table>
        <ul className="flex flex-col gap-2 px-4 pb-2 tablet:hidden">
          {rejects.rows.map((row) => (
            <li key={row.row} className="flex flex-col text-secondary">
              <span className="font-medium tabular-nums">
                {fillTemplate(words.card, { row: row.row, column: row.column })}
              </span>
              <span className="text-text-muted">{row.reason.text}</span>
            </li>
          ))}
        </ul>
        <div className="flex items-center justify-between gap-2 border-t border-border py-2 ps-card-inline pe-3 max-tablet:flex-col max-tablet:items-stretch">
          <span className="text-secondary text-text-muted tabular-nums">
            {fillTemplate(words.showing, {
              shown: rejects.rows.length,
              total: rejects.total,
            })}
          </span>
          {rejects.hasMore ? (
            <Button
              kind="tertiary"
              size="sm"
              loading={rejects.status === "loading"}
              trailingIcon={chevronDownGlyph}
              onClick={rejects.showMore}
            >
              {words.more}
            </Button>
          ) : null}
        </div>
      </section>
    </Card>
  );
}
// E4's rejected rows (E4 §4): row, column and reason in a compact table, "Showing {shown} of {total}", "Show more rows"; cards on a phone.
