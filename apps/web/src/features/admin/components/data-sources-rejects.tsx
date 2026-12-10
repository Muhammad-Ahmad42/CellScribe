"use client";

import { useId } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { chevronDownGlyph } from "@/components/ui/icons";
import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";
import { displayName, fillTemplate } from "@/lib/format";

import { useSiteRejects } from "../hooks/use-site-rejects";
import { useSiteRejectsToast } from "../hooks/use-site-rejects-toast";
import type { DataSourcesWords } from "../lib/data-sources-words";

type RejectsProps = {
  workspaceId: string;
  importId: string;
  words: DataSourcesWords;
};

export function DataSourcesRejects({
  workspaceId,
  importId,
  words,
}: RejectsProps) {
  const titleId = useId();
  const rejects = useSiteRejects(workspaceId, importId);
  const labels = words.rejects;
  useSiteRejectsToast(rejects.error, words, rejects.more);
  const file = displayName(rejects.fileName);
  const head = (
    <>
      <TableHeadCell numeric className="ps-card-inline">
        {labels.row}
      </TableHeadCell>
      <TableHeadCell>{labels.column}</TableHeadCell>
      <TableHeadCell>{labels.reason}</TableHeadCell>
    </>
  );
  return (
    <Card
      asChild
      nested
      padding="none"
      className="flex flex-col overflow-hidden"
    >
      <section aria-labelledby={titleId}>
        <div className="flex flex-col ps-card-inline pe-4 pt-card-head-start pb-3">
          <h3 id={titleId} className="text-card-heading">
            {fillTemplate(labels.title, { file })}
          </h3>
          <span className="text-meta text-text-muted">{labels.hint}</span>
        </div>
        <Table
          framed={false}
          density="compact"
          caption={fillTemplate(labels.caption, { file })}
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
                {fillTemplate(labels.card, {
                  row: row.row,
                  column: row.column,
                })}
              </span>
              <span className="text-text-muted">{row.reason.text}</span>
            </li>
          ))}
        </ul>
        <div className="flex items-center justify-between gap-2 border-t border-border py-2 ps-card-inline pe-3 max-tablet:flex-col max-tablet:items-stretch">
          <span className="text-secondary text-text-muted tabular-nums">
            {fillTemplate(labels.showing, {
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
              onClick={rejects.more}
            >
              {labels.more}
            </Button>
          ) : null}
        </div>
      </section>
    </Card>
  );
}
// The site list's rejected rows (J7 §8) in E4's compact frame: row, column, reason, "Showing {shown} of {total}", cards on a phone.
