"use client";

import { useId } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { chevronDownGlyph } from "@/components/ui/icons";
import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";
import { fillTemplate, formatCount } from "@/lib/format";

import type { FileFormatsWords } from "../lib/file-formats-words";
import type { TestRejectedRow } from "../schemas/column-map-schema";

type MappingTestRejectsProps = {
  file: string;
  rows: readonly TestRejectedRow[];
  total: number;
  more: boolean;
  loading: boolean;
  words: FileFormatsWords["rejects"];
  onMore: () => void;
};

export function MappingTestRejects(props: MappingTestRejectsProps) {
  const { file, rows, words } = props;
  const titleId = useId();
  const head = (
    <>
      <TableHeadCell numeric className="ps-card-inline">
        {words.row}
      </TableHeadCell>
      <TableHeadCell>{words.column}</TableHeadCell>
      <TableHeadCell>{words.reason}</TableHeadCell>
    </>
  );
  return (
    <Card asChild padding="none" className="flex flex-col overflow-hidden">
      <section aria-labelledby={titleId}>
        <h2
          id={titleId}
          className="ps-card-inline pe-4 pt-card-head-start pb-3 text-card-heading"
        >
          {words.title}
        </h2>
        <Table
          framed={false}
          stickyHead
          density="compact"
          minWidth="card-table"
          caption={fillTemplate(words.caption, { file })}
          head={head}
          className="max-tablet:hidden"
        >
          {rows.map((row) => (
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
          {rows.map((row) => (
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
              shown: formatCount(rows.length),
              total: formatCount(props.total),
            })}
          </span>
          {props.more ? (
            <Button
              kind="tertiary"
              size="sm"
              loading={props.loading}
              trailingIcon={chevronDownGlyph}
              onClick={props.onMore}
            >
              {words.more}
            </Button>
          ) : null}
        </div>
      </section>
    </Card>
  );
}
// J8's rows the test rejected (J8 §8, E4 §4): row, column and reason in E4's compact frame, by page, cards on a phone.
