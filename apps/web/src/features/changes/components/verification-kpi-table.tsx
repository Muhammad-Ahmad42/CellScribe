"use client";

import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import { fill } from "../lib/verification-figures";
import {
  changeText,
  samplesText,
  testText,
  valueText,
} from "../lib/verification-text";
import type { Verification, VerificationKpi } from "../lib/verification-types";
import type { VerificationWords } from "../lib/verification-words";
import { VerificationResultPill } from "./verification-result-pill";
import { VerificationRowCard } from "./verification-row-card";

type VerificationKpiTableProps = {
  verification: Verification;
  words: VerificationWords;
};

function figure(
  row: VerificationKpi,
  value: number | null,
  words: VerificationWords,
) {
  if (value !== null) return valueText(value, row.kpi.unit, words);
  return (
    <>
      <span aria-hidden="true">{words.dash}</span>
      <VisuallyHidden>{words.tooFew}</VisuallyHidden>
    </>
  );
}

function tableRow(row: VerificationKpi, words: VerificationWords) {
  const { kpis } = words;
  const tooFew = row.result === "not_enough_data";
  return (
    <TableRow key={row.kpi.code}>
      <TableCell className="min-w-kpi-name-min ps-card-inline whitespace-normal">
        <span className="flex flex-col">
          <span>{row.kpi.name}</span>
          <span className="text-meta text-text-muted">{kpis[row.role]}</span>
        </span>
      </TableCell>
      <TableCell numeric>{figure(row, row.before, words)}</TableCell>
      <TableCell numeric>{figure(row, row.after, words)}</TableCell>
      <TableCell numeric>
        {row.difference === null
          ? figure(row, null, words)
          : changeText(row.difference, row.difference_unit, words)}
      </TableCell>
      <TableCell className="whitespace-normal">
        {tooFew ? words.dash : testText(row, words)}
        <span className="block text-meta text-text-muted wide:hidden">
          {samplesText(row, words)}
        </span>
      </TableCell>
      <TableCell numeric className="whitespace-normal max-wide:hidden">
        {samplesText(row, words)}
      </TableCell>
      <TableCell>
        <VerificationResultPill result={row.result} words={words} />
      </TableCell>
    </TableRow>
  );
}

function cardRow(row: VerificationKpi, words: VerificationWords) {
  const unit = row.kpi.unit;
  const line = fill(words.kpis.cardLine, {
    before: valueText(row.before, unit, words),
    after: valueText(row.after, unit, words),
    difference: changeText(row.difference, row.difference_unit, words),
  });
  return (
    <VerificationRowCard
      key={row.kpi.code}
      name={row.kpi.name}
      mark={<VerificationResultPill result={row.result} words={words} />}
      line={line}
      extra={testText(row, words)}
    />
  );
}

export function VerificationKpiTable({
  verification,
  words,
}: VerificationKpiTableProps) {
  const { kpis } = words;
  const head = [
    kpis.kpi,
    kpis.before,
    kpis.after,
    kpis.change,
    kpis.test,
    kpis.samples,
    kpis.result,
  ];
  return (
    <Card asChild padding="none" className="flex flex-col">
      <section aria-label={kpis.title}>
        <CardHead
          title={kpis.title}
          className="flex-wrap px-card-inline pt-card-block pb-3"
        >
          <span className="text-secondary text-text-muted">{kpis.sub}</span>
        </CardHead>
        <div className="max-tablet:hidden">
          <Table
            framed={false}
            density="compact"
            minWidth="card-table"
            caption={kpis.caption}
            head={head.map((name, index) => (
              <TableHeadCell
                key={name}
                numeric={[1, 2, 3, 5].includes(index)}
                className={
                  name === kpis.samples ? "max-wide:hidden" : undefined
                }
              >
                {name}
              </TableHeadCell>
            ))}
          >
            {verification.kpis.map((row) => tableRow(row, words))}
          </Table>
        </div>
        <ul className="flex flex-col gap-2 px-4 pb-4 tablet:hidden">
          {verification.kpis.map((row) => cardRow(row, words))}
        </ul>
      </section>
    </Card>
  );
}
// D10's By KPI (D10 §4, §8): before, after, change, test with its p-value, samples and result per KPI, cards on phones.
