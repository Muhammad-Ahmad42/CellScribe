"use client";

import { useId } from "react";

import { Card } from "@/components/ui/card";
import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";
import { displayName, fillTemplate } from "@/lib/format";

import { gapText, resultText, thresholdText } from "../lib/compliance-view";
import type { ComplianceWords } from "../lib/compliance-words";
import type { PackKpi } from "../schemas/compliance-pack-schema";
import { ComplianceKpiGap } from "./compliance-kpi-gap";
import { ComplianceKpiPill } from "./compliance-kpi-pill";
import { ResultValue } from "./compliance-kpi-values";

type ComplianceKpiCardProps = {
  kpis: readonly PackKpi[];
  words: ComplianceWords;
};

function phoneLine(kpi: PackKpi, words: ComplianceWords) {
  const dash = words.kpis.dash;
  return fillTemplate(words.kpis.phone, {
    threshold: thresholdText(kpi, words),
    result: resultText(kpi.result, kpi.kpi.unit) ?? dash,
    gap: gapText(kpi.gap, words)?.shown ?? dash,
  });
}

export function ComplianceKpiCard({ kpis, words }: ComplianceKpiCardProps) {
  const headingId = useId();
  const { kpis: w } = words;
  const head = (
    <>
      <TableHeadCell scope="col">{w.kpi}</TableHeadCell>
      <TableHeadCell scope="col" numeric>
        {w.threshold}
      </TableHeadCell>
      <TableHeadCell scope="col" numeric>
        {w.result}
      </TableHeadCell>
      <TableHeadCell scope="col" numeric>
        {w.gap}
      </TableHeadCell>
      <TableHeadCell scope="col">{w.status}</TableHeadCell>
    </>
  );
  return (
    <Card asChild padding="screen" className="flex flex-col gap-3">
      <section aria-labelledby={headingId}>
        <h2 id={headingId} className="text-card-heading font-semibold">
          {w.title}
        </h2>
        <div className="max-tablet:hidden">
          <Table head={head} caption={w.caption} density="compact">
            {kpis.map((kpi) => (
              <TableRow key={kpi.slot}>
                <TableCell className="min-w-kpi-name-min font-medium whitespace-normal">
                  {displayName(kpi.kpi.name)}
                </TableCell>
                <TableCell numeric>{thresholdText(kpi, words)}</TableCell>
                <TableCell numeric>
                  <ResultValue kpi={kpi} words={words} />
                </TableCell>
                <TableCell numeric>
                  <ComplianceKpiGap kpi={kpi} words={words} />
                </TableCell>
                <TableCell>
                  <ComplianceKpiPill kpi={kpi} words={words} />
                </TableCell>
              </TableRow>
            ))}
          </Table>
        </div>
        <ul
          className="flex flex-col gap-2 tablet:hidden"
          aria-label={w.caption}
        >
          {kpis.map((kpi) => (
            <li
              key={kpi.slot}
              className="flex flex-col gap-1 rounded-md border border-border px-card-compact-inline py-3"
            >
              <span className="flex items-center justify-between gap-2">
                <span className="font-semibold">
                  {displayName(kpi.kpi.name)}
                </span>
                <ComplianceKpiPill kpi={kpi} words={words} />
              </span>
              <span className="text-meta text-text-muted tabular-nums">
                {phoneLine(kpi, words)}
              </span>
            </li>
          ))}
        </ul>
        <p className="text-meta text-text-muted">{w.outage}</p>
      </section>
    </Card>
  );
}
// G3's Regulator KPIs card (G3 §4): the KPIs against their thresholds in a table, as cards on a phone, and the outage-hours rule.
