"use client";

import { useId } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table } from "@/components/ui/table";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import type { Resource } from "@/lib/store";

import type { KpiColumns } from "../lib/column-map-rules";
import type { FileFormatsWords } from "../lib/file-formats-words";
import { countersOf, volumeKpis } from "../lib/formula-text";
import type {
  FormulaValues,
  KpiFormulaPage,
} from "../schemas/kpi-formula-schema";
import { KpiFormulaRow } from "./kpi-formula-row";

type KpiFormulasTableProps = {
  resource: Resource<KpiFormulaPage>;
  formulas: readonly FormulaValues[];
  columns: Map<number, KpiColumns> | null;
  errors: Record<number, string>;
  readOnly: boolean;
  words: FileFormatsWords;
  access: AccessWords;
  onChange: (index: number, part: Partial<FormulaValues>) => void;
  onRetry: () => void;
};

const HEAD = "max-tablet:hidden";
const ROWS = Array.from({ length: 6 }, (_, index) => index);

export function KpiFormulasTable(props: KpiFormulasTableProps) {
  const { resource, formulas, words, access } = props;
  const titleId = useId();
  const { formulas: own } = words;
  const kpis = resource.data?.data ?? [];
  const head = [
    own.kpi,
    own.unit,
    own.better,
    own.kind,
    own.formula,
    own.weight,
  ].map((label, index) => (
    <TableHeadCell
      key={label}
      className={index === 0 ? `ps-card-inline ${HEAD}` : HEAD}
    >
      {label}
    </TableHeadCell>
  ));
  const labels = {
    numerator: words.targets.numerator,
    denominator: words.targets.denominator,
  };
  const volumes = volumeKpis(kpis, formulas);
  return (
    <Card asChild padding="none" className="flex flex-col overflow-hidden">
      <section aria-labelledby={titleId} data-mapping="">
        <div className="flex flex-col ps-card-inline pe-4 pt-card-head-start pb-3">
          <h2 id={titleId} className="text-card-heading">
            {own.title}
          </h2>
          <span className="text-meta text-text-muted">{own.hint}</span>
        </div>
        {resource.status === "error" ? (
          <PartError
            nested
            title={own.errorTitle}
            error={resource.error}
            access={access}
            onRetry={props.onRetry}
          />
        ) : !resource.data ? (
          <div aria-hidden="true" className="flex flex-col">
            {ROWS.map((row) => (
              <div
                key={row}
                className="flex h-table-row items-center gap-4 border-t border-border ps-card-inline pe-4"
              >
                <Skeleton className="h-3 w-1/4" />
                <Skeleton className="h-control w-1/3" />
              </div>
            ))}
          </div>
        ) : (
          <Table
            framed={false}
            stickyHead
            caption={own.caption}
            head={<>{head}</>}
          >
            {kpis.map((kpi, index) => {
              const values = formulas[index];
              if (!values) return null;
              return (
                <KpiFormulaRow
                  key={kpi.slot}
                  {...{ kpi, values, kpis, volumes }}
                  counters={countersOf(
                    kpi,
                    props.columns?.get(kpi.slot),
                    labels,
                  )}
                  error={props.errors[kpi.slot]}
                  readOnly={props.readOnly}
                  words={words}
                  onChange={(part) => props.onChange(index, part)}
                />
              );
            })}
          </Table>
        )}
      </section>
    </Card>
  );
}
// J8's KPI formulas frame (J8 §4): workspace-wide, each KPI with its formula's parts; six skeleton rows, or its own error with Retry.
